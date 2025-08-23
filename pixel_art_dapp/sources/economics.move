/// 경제 시스템 및 수익 분배 로직
module pixel_art::economics {
    use sui::coin::{Self, Coin};
    use sui::sui::SUI;
    use sui::table::{Self, Table};
    use sui::transfer;
    use sui::tx_context::TxContext;
    use pixel_art::events;
    use pixel_art::utils;

    // ===== 에러 코드 =====
    const EInsufficientFunds: u64 = 0;

    // ===== 경제 상수 =====
    const PLATFORM_FEE_PERCENT: u8 = 5;
    const PROPOSER_FEE_PERCENT: u8 = 15;
    const CONTRIBUTORS_FEE_PERCENT: u8 = 80;
    const PERCENTAGE_BASE: u128 = 100;
    const CREATE_FEE: u64 = 100_000_000; // 0.1 SUI in MIST

    // ===== 수익 분배 구조체 =====
    public struct RevenueDistribution has drop {
        total_amount: u64,
        platform_fee: u64,
        proposer_fee: u64,
        contributors_share: u64,
    }

    // ===== 개별 기여자 지급 정보 =====
    public struct ContributorPayment has drop {
        contributor: address,
        pixel_count: u32,
        amount: u64,
    }

    // ===== 수수료 계산 함수들 =====

    /// 플랫폼 수수료 계산
    public fun calculate_platform_fee(total_amount: u64): u64 {
        ((total_amount as u128) * (PLATFORM_FEE_PERCENT as u128) / PERCENTAGE_BASE) as u64
    }

    /// 제안자 수수료 계산
    public fun calculate_proposer_fee(total_amount: u64): u64 {
        ((total_amount as u128) * (PROPOSER_FEE_PERCENT as u128) / PERCENTAGE_BASE) as u64
    }

    /// 기여자 분배 금액 계산
    public fun calculate_contributors_share(total_amount: u64): u64 {
        let platform_fee = calculate_platform_fee(total_amount);
        let proposer_fee = calculate_proposer_fee(total_amount);
        total_amount - platform_fee - proposer_fee
    }

    /// 전체 수익 분배 계산
    public fun calculate_revenue_distribution(total_amount: u64): RevenueDistribution {
        let platform_fee = calculate_platform_fee(total_amount);
        let proposer_fee = calculate_proposer_fee(total_amount);
        let contributors_share = total_amount - platform_fee - proposer_fee;

        RevenueDistribution {
            total_amount,
            platform_fee,
            proposer_fee,
            contributors_share,
        }
    }

    // ===== 개별 기여자 지급 계산 =====

    /// 개별 기여자의 지급액 계산
    public fun calculate_contributor_payment(
        contributors_share: u64,
        contributor_pixels: u32,
        total_pixels: u32
    ): u64 {
        if (total_pixels == 0) return 0;
        
        ((contributors_share as u128) * (contributor_pixels as u128) / (total_pixels as u128)) as u64
    }

    /// 모든 기여자의 지급 정보 계산
    public fun calculate_all_payments(
        contributors: &Table<address, u32>,
        contributors_share: u64,
        total_pixels: u32
    ): vector<ContributorPayment> {
        let addresses = utils::get_contributor_addresses(contributors);
        let mut payments = vector::empty<ContributorPayment>();
        let mut i = 0;
        let len = vector::length(&addresses);

        while (i < len) {
            let contributor = *vector::borrow(&addresses, i);
            let pixel_count = utils::get_contributor_pixels(contributors, contributor);
            let amount = calculate_contributor_payment(contributors_share, pixel_count, total_pixels);

            if (amount > 0) {
                vector::push_back(&mut payments, ContributorPayment {
                    contributor,
                    pixel_count,
                    amount,
                });
            };

            i = i + 1;
        };

        payments
    }

    // ===== 실제 지급 실행 함수들 =====

    /// 제안자에게 수수료 지급
    public fun pay_proposer(
        vault: &mut Coin<SUI>,
        proposer: address,
        amount: u64,
        ctx: &mut TxContext
    ) {
        if (amount > 0 && coin::value(vault) >= amount) {
            let payment = coin::split(vault, amount, ctx);
            transfer::public_transfer(payment, proposer);
        };
    }

    /// 개별 기여자에게 지급
    public fun pay_contributor(
        vault: &mut Coin<SUI>,
        payment: &ContributorPayment,
        ctx: &mut TxContext
    ) {
        if (payment.amount > 0 && coin::value(vault) >= payment.amount) {
            let coin_payment = coin::split(vault, payment.amount, ctx);
            transfer::public_transfer(coin_payment, payment.contributor);
        };
    }

    /// 모든 기여자에게 일괄 지급
    public fun pay_all_contributors(
        vault: &mut Coin<SUI>,
        payments: &vector<ContributorPayment>,
        canvas_id: sui::object::ID,
        ctx: &mut TxContext
    ) {
        let mut i = 0;
        let len = vector::length(payments);

        while (i < len) {
            let payment = vector::borrow(payments, i);
            pay_contributor(vault, payment, ctx);
            
            // 개별 지급 이벤트 발생
            events::emit_contributor_paid(
                canvas_id,
                payment.contributor,
                payment.pixel_count,
                payment.amount
            );

            i = i + 1;
        };
    }

    /// 전체 수익 분배 실행
    public fun distribute_revenue(
        vault: &mut Coin<SUI>,
        canvas_id: sui::object::ID,
        proposer: address,
        contributors: &Table<address, u32>,
        total_pixels: u32,
        ctx: &mut TxContext
    ): RevenueDistribution {
        let total_amount = coin::value(vault);
        let distribution = calculate_revenue_distribution(total_amount);

        // 제안자에게 지급
        pay_proposer(vault, proposer, distribution.proposer_fee, ctx);

        // 기여자들에게 지급
        let payments = calculate_all_payments(contributors, distribution.contributors_share, total_pixels);
        pay_all_contributors(vault, &payments, canvas_id, ctx);

        // 수익 분배 이벤트 발생
        events::emit_revenue_distributed(
            canvas_id,
            distribution.total_amount,
            distribution.platform_fee,
            distribution.proposer_fee,
            distribution.contributors_share,
            table::length(contributors)
        );

        distribution
    }

    // ===== 최소 입찰가 계산 =====

    /// 현재 입찰가에 따른 최소 증가폭 계산
    public fun calculate_min_bid_increment(current_bid: u64): u64 {
        if (current_bid == 0) {
            0 // 시작가는 0
        } else if (current_bid <= 10_000_000_000) { // 10 SUI 이하
            100_000_000 // +0.1 SUI
        } else if (current_bid <= 100_000_000_000) { // 100 SUI 이하
            1_000_000_000 // +1 SUI
        } else if (current_bid <= 1_000_000_000_000) { // 1000 SUI 이하
            5_000_000_000 // +5 SUI
        } else {
            10_000_000_000 // +10 SUI
        }
    }

    /// 최소 입찰가 계산
    public fun calculate_min_bid(current_bid: u64): u64 {
        current_bid + calculate_min_bid_increment(current_bid)
    }

    // ===== 캔버스 생성 수수료 =====

    /// 캔버스 생성 수수료 확인
    public fun validate_create_fee(payment: &Coin<SUI>) {
        assert!(coin::value(payment) >= CREATE_FEE, EInsufficientFunds);
    }

    /// 생성 수수료를 treasury에 추가
    public fun collect_create_fee(
        treasury: &mut Coin<SUI>,
        payment: Coin<SUI>
    ) {
        coin::join(treasury, payment);
    }

    // ===== 상수 접근자 =====

    public fun platform_fee_percent(): u8 { PLATFORM_FEE_PERCENT }
    public fun proposer_fee_percent(): u8 { PROPOSER_FEE_PERCENT }
    public fun contributors_fee_percent(): u8 { CONTRIBUTORS_FEE_PERCENT }
    public fun create_fee(): u64 { CREATE_FEE }

    // ===== 정보 조회 함수들 =====

    public fun get_total_amount(distribution: &RevenueDistribution): u64 {
        distribution.total_amount
    }

    public fun get_platform_fee(distribution: &RevenueDistribution): u64 {
        distribution.platform_fee
    }

    public fun get_proposer_fee(distribution: &RevenueDistribution): u64 {
        distribution.proposer_fee
    }

    public fun get_contributors_share(distribution: &RevenueDistribution): u64 {
        distribution.contributors_share
    }

    public fun get_contributor_address(payment: &ContributorPayment): address {
        payment.contributor
    }

    public fun get_contributor_pixels(payment: &ContributorPayment): u32 {
        payment.pixel_count
    }

    public fun get_contributor_amount(payment: &ContributorPayment): u64 {
        payment.amount
    }

    // ===== 테스트 헬퍼 함수들 =====

    #[test_only]
    /// 테스트용 수익 분배 생성
    public fun create_test_distribution(total: u64): RevenueDistribution {
        calculate_revenue_distribution(total)
    }

    #[test_only]
    /// 테스트용 기여자 지급 정보 생성
    public fun create_test_payment(
        contributor: address,
        pixels: u32,
        amount: u64
    ): ContributorPayment {
        ContributorPayment {
            contributor, 
            pixel_count: pixels,
            amount,
        }
    }
}