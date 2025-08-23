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
    const EInsufficientFunds: u64 = 5;

    // ===== 상수 =====
    const AUCTION_DURATION_MS: u64 = 60000; // 1분

    // ===== 경매 구조체 =====
    
    /// 경매 정보
    public struct Auction has store {
        /// 경매 시작 시간
        start_time: u64,
        /// 경매 종료 시간
        end_time: u64,
        /// 현재 최고 입찰자
        highest_bidder: Option<address>,
        /// 현재 최고 입찰가
        highest_bid: u64,
        /// 입찰금 저장소 (실제 코인 관리)
        bid_vault: Option<Coin<SUI>>,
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
            bid_vault: option::none(),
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

        // 기존 vault에서 코인 추출 (있다면)
        let mut current_vault = if (option::is_some(&auction.bid_vault)) {
            option::extract(&mut auction.bid_vault)
        } else {
            coin::zero<SUI>(ctx)
        };

        // 이전 최고 입찰자에게 환불
        let previous_bidder = auction.highest_bidder;
        let previous_amount = auction.highest_bid;
        
        if (option::is_some(&previous_bidder) && previous_amount > 0) {
            let refund = coin::split(&mut current_vault, previous_amount, ctx);
            transfer::public_transfer(refund, *option::borrow(&previous_bidder));
        };

        // 새 입찰금을 vault에 추가
        coin::join(&mut current_vault, bid_coin);

        // 새로운 입찰 정보 업데이트
        auction.highest_bidder = option::some(sender);
        auction.highest_bid = bid_amount;
        
        // vault를 다시 저장 - 기존 vault는 이미 비어있으므로 안전하게 설정
        option::fill(&mut auction.bid_vault, current_vault);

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

    /// 경매 정산 실행 및 수익 분배 (경매 구조체 소멸)
    public fun settle_auction(
        auction: Auction,  // &mut 대신 소유권으로 받아서 자동 소멸
        canvas_id: ID,
        proposer: address,
        contributors: &Table<address, u32>,
        total_pixels: u32,
        clock: &Clock,
        ctx: &mut TxContext
    ): (Option<address>, u64) {
        let current_time = clock::timestamp_ms(clock);
        
        // 경매 종료 및 미정산 확인
        assert!(current_time >= auction.end_time, EAuctionNotEnded);
        assert!(!auction.is_settled, EAuctionAlreadySettled);

        // 경매 구조체 분해 (자동 정리)
        let Auction {
            start_time: _,
            end_time: _,
            highest_bidder,
            highest_bid,
            bid_vault,
            is_settled: _,
        } = auction;

        if (option::is_some(&highest_bidder) && highest_bid > 0 && option::is_some(&bid_vault)) {
            let winner = *option::borrow(&highest_bidder);
            let final_amount = highest_bid;

            // 입찰금 vault에서 코인 추출
            let mut vault = option::destroy_some(bid_vault);
            
            // 실제 수익 분배 실행
            let _distribution = economics::distribute_revenue(
                &mut vault,
                canvas_id,
                proposer,
                contributors,
                total_pixels,
                ctx
            );

            // 남은 코인(플랫폼 수수료)은 모듈로 전송
            if (coin::value(&vault) > 0) {
                transfer::public_transfer(vault, @pixel_art);
            } else {
                coin::destroy_zero(vault);
            };

            // 정산 완료 이벤트 발생 (NFT ID는 임시로 canvas_id 사용)
            events::emit_auction_settled(
                canvas_id,
                winner,
                final_amount,
                canvas_id, // NFT ID (실제로는 생성된 NFT ID여야 함)
                clock::timestamp_ms(clock)
            );

            // highest_bidder는 이미 사용했으므로 추가 정리 불필요

            (option::some(winner), final_amount)
        } else {
            // 입찰자가 없는 경우 - 모든 옵션 정리
            if (option::is_some(&highest_bidder)) {
                option::destroy_some(highest_bidder);
            } else {
                option::destroy_none(highest_bidder);
            };

            if (option::is_some(&bid_vault)) {
                let vault = option::destroy_some(bid_vault);
                coin::destroy_zero(vault);
            } else {
                option::destroy_none(bid_vault);
            };

            events::emit_auction_settled(
                canvas_id,
                @0x0, // 더미 주소 (입찰자 없음)
                0,
                canvas_id,
                clock::timestamp_ms(clock)
            );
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
        if (option::is_some(&auction.bid_vault)) {
            coin::value(option::borrow(&auction.bid_vault))
        } else {
            0
        }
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
            bid_vault: option::none(),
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
            bid_vault: option::none(),
            is_settled: false,
        }
    }
}