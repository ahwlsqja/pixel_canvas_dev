/// 경매 시스템 모듈
module pixel_art::auction {
    use sui::coin::{Self, Coin};
    use sui::sui::SUI;
    use sui::tx_context::{Self, TxContext};
    use sui::transfer;
    use sui::clock::{Self, Clock};
    use sui::object::ID;
    use sui::table::Table;
    use std::option::{Self, Option};
    use pixel_art::events;
    use pixel_art::economics;

    // ===== 에러 코드 =====
    const EAuctionNotStarted: u64 = 0;
    const EAuctionEnded: u64 = 1;
    const EBidTooLow: u64 = 2;
    const EAuctionNotEnded: u64 = 3;
    const EAuctionAlreadySettled: u64 = 4;

    // ===== 상수 =====
    const AUCTION_DURATION_MS: u64 = 86400000; // 24시간

    // ===== 경매 구조체 =====
    
    /// 경매 정보
    public struct Auction has store, drop {
        /// 경매 시작 시간
        start_time: u64,
        /// 경매 종료 시간
        end_time: u64,
        /// 현재 최고 입찰자
        highest_bidder: Option<address>,
        /// 현재 최고 입찰가
        highest_bid: u64,
        /// 경매 정산 여부
        is_settled: bool,
    }

    // ===== 경매 시작 =====

    /// 새 경매 생성
    public fun create_auction(clock: &Clock, _ctx: &mut TxContext): Auction {
        let current_time = clock::timestamp_ms(clock);
        Auction {
            start_time: current_time,
            end_time: current_time + AUCTION_DURATION_MS,
            highest_bidder: option::none(),
            highest_bid: 0,
            is_settled: false,
        }
    }

    /// 캔버스 완성 시 경매 시작
    public fun start_auction(
        canvas_id: ID,
        clock: &Clock,
        ctx: &mut TxContext
    ): Auction {
        let auction = create_auction(clock, ctx);
        
        // 경매 시작 이벤트 발생
        events::emit_auction_started(
            canvas_id,
            auction.start_time,
            auction.end_time
        );
        
        auction
    }

    // ===== 입찰 관련 =====

    /// 입찰하기
    public fun place_bid(
        auction: &mut Auction,
        canvas_id: ID,
        bid_coin: Coin<SUI>,
        clock: &Clock,
        ctx: &mut TxContext
    ) {
        let current_time = clock::timestamp_ms(clock);
        let bid_amount = coin::value(&bid_coin);
        let sender = tx_context::sender(ctx);

        // 경매 진행 중인지 확인
        assert!(current_time >= auction.start_time, EAuctionNotStarted);
        assert!(current_time < auction.end_time, EAuctionEnded);

        // 최소 입찰가 확인
        let min_bid = economics::calculate_min_bid(auction.highest_bid);
        assert!(bid_amount >= min_bid, EBidTooLow);

        // 이전 최고 입찰자에게 환불 (실제로는 별도 vault에서 관리)
        let previous_bidder = auction.highest_bidder;
        let previous_amount = auction.highest_bid;

        // 새로운 입찰 정보 업데이트
        auction.highest_bidder = option::some(sender);
        auction.highest_bid = bid_amount;
        
        // 입찰금은 별도로 관리 (간소화)
        transfer::public_transfer(bid_coin, @pixel_art); // 임시로 모듈 주소로 전송

        // 입찰 이벤트 발생
        events::emit_bid_placed(
            canvas_id,
            sender,
            bid_amount,
            previous_bidder,
            previous_amount,
            current_time
        );
    }

    // ===== 경매 정산 =====

    /// 경매 정산 가능 여부 확인
    public fun can_settle_auction(auction: &Auction, clock: &Clock): bool {
        let current_time = clock::timestamp_ms(clock);
        current_time >= auction.end_time && !auction.is_settled
    }

    /// 경매 정산 실행 (간소화 버전)
    public fun settle_auction(
        auction: &mut Auction,
        _canvas_id: ID,
        _proposer: address,
        _contributors: &Table<address, u32>,
        _total_pixels: u32,
        clock: &Clock,
        _ctx: &mut TxContext
    ): (Option<address>, u64) {
        let current_time = clock::timestamp_ms(clock);
        
        // 경매 종료 및 미정산 확인
        assert!(current_time >= auction.end_time, EAuctionNotEnded);
        assert!(!auction.is_settled, EAuctionAlreadySettled);

        auction.is_settled = true;

        if (option::is_some(&auction.highest_bidder) && auction.highest_bid > 0) {
            let winner = *option::borrow(&auction.highest_bidder);
            let final_amount = auction.highest_bid;

            // 수익 분배는 간소화 (실제로는 별도 vault에서 처리)
            // economics::distribute_revenue 호출하지 않음

            (option::some(winner), final_amount)
        } else {
            // 입찰자가 없는 경우
            (option::none(), 0)
        }
    }

    // ===== 경매 정보 조회 =====

    public fun get_start_time(auction: &Auction): u64 {
        auction.start_time
    }

    public fun get_end_time(auction: &Auction): u64 {
        auction.end_time
    }

    public fun get_highest_bidder(auction: &Auction): Option<address> {
        auction.highest_bidder
    }

    public fun get_highest_bid(auction: &Auction): u64 {
        auction.highest_bid
    }

    public fun is_auction_active(auction: &Auction, clock: &Clock): bool {
        let current_time = clock::timestamp_ms(clock);
        current_time >= auction.start_time && current_time < auction.end_time
    }

    public fun is_auction_ended(auction: &Auction, clock: &Clock): bool {
        let current_time = clock::timestamp_ms(clock);
        current_time >= auction.end_time
    }

    public fun is_settled(auction: &Auction): bool {
        auction.is_settled
    }

    public fun get_remaining_time(auction: &Auction, clock: &Clock): u64 {
        let current_time = clock::timestamp_ms(clock);
        if (current_time >= auction.end_time) {
            0
        } else {
            auction.end_time - current_time
        }
    }

    public fun get_bid_vault_balance(auction: &Auction): u64 {
        auction.highest_bid // 간소화: 현재 최고 입찰가 반환
    }

    // ===== 경매 상태 확인 =====

    /// 입찰 가능한지 확인
    public fun can_place_bid(auction: &Auction, clock: &Clock): bool {
        is_auction_active(auction, clock) && !auction.is_settled
    }

    /// 주어진 금액이 유효한 입찰가인지 확인
    public fun is_valid_bid_amount(auction: &Auction, amount: u64): bool {
        let min_bid = economics::calculate_min_bid(auction.highest_bid);
        amount >= min_bid
    }

    /// 경매 진행률 계산 (0-100)
    public fun get_auction_progress(auction: &Auction, clock: &Clock): u8 {
        let current_time = clock::timestamp_ms(clock);
        
        if (current_time <= auction.start_time) {
            0
        } else if (current_time >= auction.end_time) {
            100
        } else {
            let elapsed = current_time - auction.start_time;
            let total_duration = auction.end_time - auction.start_time;
            ((elapsed * 100) / total_duration) as u8
        }
    }

    // ===== 경매 관리 (응급 상황용) =====

    /// 경매 긴급 종료 (관리자 전용)
    public fun emergency_end_auction(auction: &mut Auction, clock: &Clock) {
        let current_time = clock::timestamp_ms(clock);
        auction.end_time = current_time;
    }

    /// 경매 시간 연장 (관리자 전용)
    public fun extend_auction(auction: &mut Auction, additional_time: u64) {
        auction.end_time = auction.end_time + additional_time;
    }

    // ===== 상수 접근자 =====

    public fun auction_duration_ms(): u64 { AUCTION_DURATION_MS }

    // ===== 테스트 헬퍼 함수들 =====

    #[test_only]
    /// 테스트용 경매 생성
    public fun create_test_auction(
        start_time: u64,
        _ctx: &mut TxContext
    ): Auction {
        Auction {
            start_time,
            end_time: start_time + AUCTION_DURATION_MS,
            highest_bidder: option::none(),
            highest_bid: 0,
            is_settled: false,
        }
    }

    #[test_only]
    /// 테스트용 입찰이 있는 경매 생성
    public fun create_auction_with_bid(
        start_time: u64,
        bidder: address,
        bid_amount: u64,
        _ctx: &mut TxContext
    ): Auction {
        Auction {
            start_time,
            end_time: start_time + AUCTION_DURATION_MS,
            highest_bidder: option::some(bidder),
            highest_bid: bid_amount,
            is_settled: false,
        }
    }
}