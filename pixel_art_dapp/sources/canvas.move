/// 픽셀 캔버스 핵심 로직
module pixel_art::canvas {
    use std::string::String;
    use std::option::{Self, Option};
    use std::vector;
    use sui::object::{Self, UID};
    use sui::tx_context::{Self, TxContext};
    use sui::transfer;
    use sui::clock::{Self, Clock};
    use sui::table::{Self, Table};
    use pixel_art::events;
    use pixel_art::utils;
    use pixel_art::auction::{Self, Auction};

    // ===== 에러 코드 =====
    const ECanvasNotCompleted: u64 = 0;
    const ECanvasAlreadyCompleted: u64 = 1;
    const ECanvasNotTransferred: u64 = 2;
    const ENotAuthorizedRecipient: u64 = 3;

    // ===== 캔버스 구조체 =====
    
    /// 픽셀 캔버스 메인 구조체 (Shared Object)
    public struct Canvas has key, store {
        id: UID,
        /// 캔버스 제목
        title: String,
        /// 캔버스 설명
        description: String,
        /// 캔버스 제안자
        proposer: address,
        /// 픽셀 색상 배열 (64)
        colors: vector<u32>,
        /// 칠해진 픽셀 수
        pixel_count: u32,
        /// 기여자별 픽셀 수
        contributors: Table<address, u32>,
        /// 마지막 픽셀 칠한 시간 (쿨다운용)
        last_paint_ms: Table<address, u64>,
        /// 완성 여부
        is_completed: bool,
        /// 완성 시간
        completion_time: Option<u64>,
        /// 경매 정보
        auction: Option<Auction>,
        /// SVG 이미지 데이터 (완성 시 생성)
        svg_data: Option<String>,
        /// 경매 승리자
        auction_winner: Option<address>,
        /// 소유권 이전 여부
        is_transferred: bool,
        /// 이전받은 주소
        transferred_to: Option<address>,
        /// 이전 시간
        transfer_time: Option<u64>,
    }

    /// 낙찰자 소유의 Canvas (Owned Object)
    public struct OwnedCanvas has key, store {
        id: UID,
        /// 원본 Shared Canvas ID
        original_canvas_id: ID,
        /// 캔버스 제목
        title: String,
        /// 캔버스 설명
        description: String,
        /// 캔버스 제안자
        proposer: address,
        /// 픽셀 색상 배열 (64)
        colors: vector<u32>,
        /// 칠해진 픽셀 수
        pixel_count: u32,
        /// 완성 시간
        completion_time: Option<u64>,
        /// SVG 이미지 데이터
        svg_data: Option<String>,
        /// 경매 승리자 (본인)
        auction_winner: Option<address>,
        /// 이전 시간
        transfer_time: Option<u64>,
    }

    // ===== 캔버스 생성 =====

    /// 새 캔버스 생성
    public fun create_canvas(
        title: String,
        description: String,
        proposer: address,
        clock: &Clock,
        ctx: &mut TxContext
    ): Canvas {
        let canvas_id = object::new(ctx);
        let creation_time = clock::timestamp_ms(clock);

        // 이벤트 발생
        events::emit_canvas_created(
            object::uid_to_inner(&canvas_id),
            title,
            description,
            proposer,
            creation_time
        );

        Canvas {
            id: canvas_id,
            title,
            description,
            proposer,
            colors: utils::create_empty_colors(),
            pixel_count: 0,
            contributors: table::new<address, u32>(ctx),
            last_paint_ms: table::new<address, u64>(ctx),
            is_completed: false,
            completion_time: option::none(),
            auction: option::none(),
            svg_data: option::none(),
            auction_winner: option::none(),
            is_transferred: false,
            transferred_to: option::none(),
            transfer_time: option::none(),
        }
    }

    /// 캔버스를 공유 객체로 만들기
    public fun share_canvas(canvas: Canvas) {
        transfer::share_object(canvas);
    }

    /// 캔버스 생성 및 공유를 한 번에 처리
    public entry fun create_and_share_canvas(
        title: String,
        description: String,
        proposer: address,
        clock: &Clock,
        ctx: &mut TxContext
    ) {
        let canvas = create_canvas(title, description, proposer, clock, ctx);
        share_canvas(canvas);
    }

    // ===== 픽셀 칠하기 =====

    /// 픽셀 칠하기 메인 함수
    public entry fun paint_pixel(
        canvas: &mut Canvas,
        x: u8,
        y: u8,
        color: u32,
        clock: &Clock,
        ctx: &mut TxContext
    ) {
        // 캔버스가 완성되지 않았는지 확인
        assert!(!canvas.is_completed, ECanvasAlreadyCompleted);
        
        let sender = tx_context::sender(ctx);
        let current_time = clock::timestamp_ms(clock);
        
        // 좌표 유효성 검사
        utils::validate_coordinates(x, y);
        
        // 쿨다운 체크
        utils::validate_cooldown(&canvas.last_paint_ms, sender, clock);

        // 픽셀 인덱스 계산 및 빈 픽셀 확인
        let index = utils::coordinates_to_index(x, y);
        utils::validate_pixel_empty(&canvas.colors, index);
        
        // 색상 정규화 및 설정
        let final_color = utils::normalize_color(color);
        *vector::borrow_mut(&mut canvas.colors, index) = final_color;
        
        // 기여자 정보 업데이트
        utils::update_contributor_count(&mut canvas.contributors, sender);
        
        // 쿨다운 업데이트
        utils::update_cooldown(&mut canvas.last_paint_ms, sender, current_time);
        
        // 픽셀 카운트 증가
        canvas.pixel_count = canvas.pixel_count + 1;

        // 픽셀 칠하기 이벤트 발생
        events::emit_pixel_painted(
            object::id(canvas),
            sender,
            x,
            y,
            final_color,
            canvas.pixel_count,
            current_time
        );

        // 캔버스 완성 체크
        if (utils::is_canvas_completed(canvas.pixel_count)) {
            complete_canvas(canvas, clock, ctx);
        };
    }

    // ===== 캔버스 완성 =====

    /// 캔버스 완성 처리
    fun complete_canvas(canvas: &mut Canvas, clock: &Clock, ctx: &mut TxContext) {
        let completion_time = clock::timestamp_ms(clock);
        
        canvas.is_completed = true;
        canvas.completion_time = option::some(completion_time);
        
        // SVG 이미지 데이터 생성
        let svg_data = utils::generate_svg(&canvas.colors);
        canvas.svg_data = option::some(svg_data);
        
        // 경매 시작
        let auction = auction::start_auction(object::id(canvas), clock, ctx);
        option::fill(&mut canvas.auction, auction);

        // 캔버스 완성 이벤트 발생
        events::emit_canvas_completed(
            object::id(canvas),
            canvas.title,
            canvas.proposer,
            table::length(&canvas.contributors),
            completion_time
        );
    }

    // ===== 경매 관련 =====

    /// 입찰하기
    public entry fun place_bid(
        canvas: &mut Canvas,
        bid_coin: sui::coin::Coin<sui::sui::SUI>,
        clock: &Clock,
        ctx: &mut TxContext
    ) {
        assert!(canvas.is_completed, ECanvasNotCompleted);
        assert!(option::is_some(&canvas.auction), ECanvasNotCompleted);
        
        let canvas_id = object::id(canvas);
        let auction = option::borrow_mut(&mut canvas.auction);
        auction::place_bid(auction, canvas_id, bid_coin, clock, ctx);
    }

    /// 경매 정산 (Canvas를 owned object로 전송)
    public entry fun settle_auction(
        canvas: &mut Canvas,
        clock: &Clock,
        ctx: &mut TxContext
    ) {
        assert!(canvas.is_completed, ECanvasNotCompleted);
        assert!(option::is_some(&canvas.auction), ECanvasNotCompleted);
        assert!(option::is_none(&canvas.auction_winner), 0); // 이미 정산되었는지 확인
        
        let canvas_id = object::id(canvas);
        let canvas_proposer = canvas.proposer;
        let canvas_pixel_count = canvas.pixel_count;
        
        // Check if auction can be settled first
        {
            let auction = option::borrow(&canvas.auction);
            assert!(auction::can_settle_auction(auction, clock), 0);
        };
        
        // Now settle the auction (소유권으로 전달)
        let auction = option::extract(&mut canvas.auction);
        let (winner_opt, final_amount) = auction::settle_auction(
            auction,
            canvas_id,
            canvas_proposer,
            &canvas.contributors,
            canvas_pixel_count,
            clock,
            ctx
        );
        
        // 경매는 이미 extract되어 settle_auction으로 소멸됨 - canvas.auction은 자동으로 None 상태

        // 낙찰자가 있으면 Canvas 소유권을 낙찰자에게 이전
        if (option::is_some(&winner_opt)) {
            let winner = *option::borrow(&winner_opt);
            
            // Canvas 소유권 이전 처리
            transfer_canvas_ownership(canvas, winner, clock);

            // 경매 정산 이벤트 발생
            events::emit_auction_settled(
                canvas_id,
                winner,
                final_amount,
                canvas_id, // Canvas 자체가 자산이므로 canvas_id 사용
                clock::timestamp_ms(clock)
            );
        } else {
            // 낙찰자가 없으면 proposer에게 Canvas 이전
            transfer_canvas_ownership(canvas, canvas_proposer, clock);

            events::emit_auction_settled(
                canvas_id,
                canvas_proposer, // proposer가 받음
                0, // 낙찰가 없음
                canvas_id,
                clock::timestamp_ms(clock)
            );
        };
    }

    /// Canvas 소유권을 특정 주소로 이전
    fun transfer_canvas_ownership(canvas: &mut Canvas, new_owner: address, clock: &Clock) {
        let current_time = clock::timestamp_ms(clock);
        
        // Canvas 소유권 이전 정보 업데이트
        canvas.auction_winner = option::some(new_owner);
        canvas.is_transferred = true;
        canvas.transferred_to = option::some(new_owner);
        canvas.transfer_time = option::some(current_time);
        
        // Canvas 소유권 이전 이벤트 발생
        events::emit_canvas_transferred(
            object::id(canvas),
            new_owner,
            current_time
        );
    }

    /// Canvas 데이터를 복사하여 새로운 Owned Object 생성
    public fun create_owned_canvas_copy(
        canvas: &Canvas,
        recipient: address, 
        ctx: &mut TxContext
    ): OwnedCanvas {
        // Canvas가 이전되었는지 확인
        assert!(canvas.is_transferred, ECanvasNotTransferred);
        assert!(option::is_some(&canvas.transferred_to), ECanvasNotTransferred);
        
        let intended_recipient = *option::borrow(&canvas.transferred_to);
        assert!(recipient == intended_recipient, ENotAuthorizedRecipient);
        
        // 새로운 Owned Canvas 생성
        OwnedCanvas {
            id: object::new(ctx),
            original_canvas_id: object::id(canvas),
            title: canvas.title,
            description: canvas.description,
            proposer: canvas.proposer,
            colors: canvas.colors,
            pixel_count: canvas.pixel_count,
            completion_time: canvas.completion_time,
            svg_data: canvas.svg_data,
            auction_winner: canvas.auction_winner,
            transfer_time: canvas.transfer_time,
        }
    }

    /// 낙찰자가 소유권을 받기 위해 호출하는 함수
    public entry fun claim_canvas_ownership(
        canvas: &Canvas,
        clock: &Clock,
        ctx: &mut TxContext
    ) {
        let sender = tx_context::sender(ctx);
        let owned_canvas = create_owned_canvas_copy(canvas, sender, ctx);
        let owned_id = object::id(&owned_canvas);
        
        // Owned Canvas를 낙찰자에게 전송
        transfer::transfer(owned_canvas, sender);
        
        // 소유권 청구 이벤트 발생 (새 이벤트 함수 필요)
        events::emit_canvas_transferred(
            object::id(canvas),
            sender,
            clock::timestamp_ms(clock)
        );
    }

    /// Canvas 비활성화 (원본 삭제 대신)
    public fun deactivate_shared_canvas(canvas: &mut Canvas, clock: &Clock) {
        canvas.is_transferred = true;
        canvas.transfer_time = option::some(clock::timestamp_ms(clock));
    }


    // ===== 정보 조회 함수들 =====

    /// 캔버스 기본 정보 조회
    public fun get_canvas_info(canvas: &Canvas): (
        String,           // title
        String,           // description  
        address,          // proposer
        u32,              // pixel_count
        bool,             // is_completed
        Option<u64>,      // completion_time
        Option<address>,  // highest_bidder
        u64               // highest_bid
    ) {
        let (highest_bidder, highest_bid) = if (option::is_some(&canvas.auction)) {
            let auction = option::borrow(&canvas.auction);
            (auction::get_highest_bidder(auction), auction::get_highest_bid(auction))
        } else {
            (option::none(), 0)
        };

        (
            canvas.title,
            canvas.description,
            canvas.proposer,
            canvas.pixel_count,
            canvas.is_completed,
            canvas.completion_time,
            highest_bidder,
            highest_bid
        )
    }

    /// 특정 좌표의 픽셀 색상 조회
    public fun get_pixel_color(canvas: &Canvas, x: u8, y: u8): u32 {
        utils::validate_coordinates(x, y);
        let index = utils::coordinates_to_index(x, y);
        *vector::borrow(&canvas.colors, index)
    }

    /// 기여자의 픽셀 수 조회
    public fun get_contributor_count(canvas: &Canvas, addr: address): u32 {
        utils::get_contributor_pixels(&canvas.contributors, addr)
    }

    /// 쿨다운 상태 확인
    public fun can_paint_now(canvas: &Canvas, addr: address, clock: &Clock): bool {
        utils::is_cooldown_expired(&canvas.last_paint_ms, addr, clock::timestamp_ms(clock))
    }

    /// 경매 정보 조회
    public fun get_auction_info(canvas: &Canvas, clock: &Clock): (
        Option<u64>,      // start_time
        Option<u64>,      // end_time
        Option<address>,  // highest_bidder
        u64,              // highest_bid
        bool,             // is_active
        u64               // remaining_time
    ) {
        if (option::is_some(&canvas.auction)) {
            let auction = option::borrow(&canvas.auction);
            (
                option::some(auction::get_start_time(auction)),
                option::some(auction::get_end_time(auction)),
                auction::get_highest_bidder(auction),
                auction::get_highest_bid(auction),
                auction::is_auction_active(auction, clock),
                auction::get_remaining_time(auction, clock)
            )
        } else {
            (option::none(), option::none(), option::none(), 0, false, 0)
        }
    }

    /// 캔버스 진행률 조회
    public fun get_progress_info(canvas: &Canvas): (u32, u32, u8, u64) {
        (
            canvas.pixel_count,
            utils::total_pixels(),
            utils::calculate_completion_percentage(canvas.pixel_count),
            table::length(&canvas.contributors)
        )
    }

    /// 전체 색상 배열 조회 (읽기 전용)
    public fun get_colors(canvas: &Canvas): vector<u32> {
        canvas.colors
    }

    /// 기여자 목록 조회
    public fun get_contributors(canvas: &Canvas): vector<address> {
        utils::get_contributor_addresses(&canvas.contributors)
    }

    // ===== 상태 확인 함수들 =====

    public fun is_completed(canvas: &Canvas): bool {
        canvas.is_completed
    }

    public fun has_auction(canvas: &Canvas): bool {
        option::is_some(&canvas.auction)
    }

    public fun is_auction_active(canvas: &Canvas, clock: &Clock): bool {
        if (option::is_some(&canvas.auction)) {
            let auction = option::borrow(&canvas.auction);
            auction::is_auction_active(auction, clock)
        } else {
            false
        }
    }

    public fun is_auction_ended(canvas: &Canvas, clock: &Clock): bool {
        if (option::is_some(&canvas.auction)) {
            let auction = option::borrow(&canvas.auction);
            auction::is_auction_ended(auction, clock)
        } else {
            false
        }
    }

    public fun can_settle(canvas: &Canvas, clock: &Clock): bool {
        if (option::is_some(&canvas.auction)) {
            let auction = option::borrow(&canvas.auction);
            auction::can_settle_auction(auction, clock)
        } else {
            false
        }
    }

    public fun get_svg_data(canvas: &Canvas): Option<String> {
        canvas.svg_data
    }

    public fun has_svg_data(canvas: &Canvas): bool {
        option::is_some(&canvas.svg_data)
    }

    public fun get_auction_winner(canvas: &Canvas): Option<address> {
        canvas.auction_winner
    }

    public fun has_auction_winner(canvas: &Canvas): bool {
        option::is_some(&canvas.auction_winner)
    }

    // ===== 관리 함수들 =====

    /// 캔버스 제목 업데이트 (제안자만 가능)
    public fun update_title(canvas: &mut Canvas, new_title: String, ctx: &TxContext) {
        assert!(tx_context::sender(ctx) == canvas.proposer, 0);
        assert!(!canvas.is_completed, ECanvasAlreadyCompleted);
        canvas.title = new_title;
    }

    /// 캔버스 설명 업데이트 (제안자만 가능)
    public fun update_description(canvas: &mut Canvas, new_description: String, ctx: &TxContext) {
        assert!(tx_context::sender(ctx) == canvas.proposer, 0);
        assert!(!canvas.is_completed, ECanvasAlreadyCompleted);
        canvas.description = new_description;
    }

    // ===== 검증 함수들 =====

    /// 픽셀 데이터 무결성 검증
    public fun verify_pixel_data(canvas: &Canvas): bool {
        utils::validate_colors_size(&canvas.colors);
        let painted_count = count_painted_pixels(&canvas.colors);
        painted_count == canvas.pixel_count
    }

    /// 칠해진 픽셀 수 계산
    fun count_painted_pixels(colors: &vector<u32>): u32 {
        let mut count = 0;
        let mut i = 0;
        let len = vector::length(colors);
        
        while (i < len) {
            if (*vector::borrow(colors, i) != 0) {
                count = count + 1;
            };
            i = i + 1;
        };
        
        count
    }

    // ===== 테스트 헬퍼 함수들 =====

    #[test_only]
    /// 테스트용 캔버스 생성
    public fun create_test_canvas(
        title: String,
        proposer: address,
        ctx: &mut TxContext
    ): Canvas {
        Canvas {
            id: object::new(ctx),
            title,
            description: std::string::utf8(b"Test canvas"),
            proposer,
            colors: utils::create_empty_colors(),
            pixel_count: 0,
            contributors: table::new<address, u32>(ctx),
            last_paint_ms: table::new<address, u64>(ctx),
            is_completed: false,
            completion_time: option::none(),
            auction: option::none(),
            svg_data: option::none(),
            auction_winner: option::none(),
            is_transferred: false,
            transferred_to: option::none(),
            transfer_time: option::none(),
        }
    }

    #[test_only]
    /// 테스트용 완성된 캔버스 생성
    public fun create_completed_test_canvas(
        title: String,
        proposer: address,
        ctx: &mut TxContext
    ): Canvas {
        let mut canvas = create_test_canvas(title, proposer, ctx);
        canvas.colors = utils::create_test_colors(64);
        canvas.pixel_count = 64;
        canvas.is_completed = true;
        canvas.completion_time = option::some(utils::test_timestamp());
        canvas.auction = option::some(auction::create_test_auction(utils::test_timestamp(), ctx));
        
        // 테스트용 SVG 데이터 생성
        let svg_data = utils::generate_svg(&canvas.colors);
        canvas.svg_data = option::some(svg_data);
        
        canvas
    }

    #[test_only]
    /// 테스트용 픽셀 직접 설정
    public fun set_test_pixel(canvas: &mut Canvas, x: u8, y: u8, color: u32) {
        let index = utils::coordinates_to_index(x, y);
        *vector::borrow_mut(&mut canvas.colors, index) = color;
        canvas.pixel_count = canvas.pixel_count + 1;
    }

    #[test_only]
    /// 테스트용 기여자 추가
    public fun add_test_contributor(canvas: &mut Canvas, contributor: address, pixels: u32) {
        table::add(&mut canvas.contributors, contributor, pixels);
    }
}