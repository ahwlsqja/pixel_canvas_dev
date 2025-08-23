/// 캔버스 팩토리 관리 모듈
module pixel_art::factory {
    use sui::object;
    use sui::tx_context;
    use sui::coin::{Self, Coin};
    use sui::sui::SUI;
    use sui::clock::Clock;
    use pixel_art::canvas;
    use pixel_art::economics;

    // ===== 에러 코드 =====

    // ===== 팩토리 싱글톤 =====
    
    /// 캔버스 팩토리 - 전체 시스템 관리
    public struct Factory has key {
        id: object::UID,
        /// 플랫폼 수수료 보관
        treasury: Coin<SUI>,
        /// 생성된 총 캔버스 수
        total_canvases: u64,
        /// 완성된 캔버스 수
        completed_canvases: u64,
        /// 총 거래량
        total_volume: u64,
        /// 팩토리 생성 시간
        created_at: u64,
    }

    // ===== 팩토리 초기화 =====

    /// 팩토리 초기화 (모듈 배포 시 한 번만 실행)
    fun init(ctx: &mut TxContext) {
        let factory = Factory {
            id: object::new(ctx),
            treasury: coin::zero<SUI>(ctx),
            total_canvases: 0,
            completed_canvases: 0,
            total_volume: 0,
            created_at: 0, // 실제로는 현재 시간으로 설정
        };
        transfer::share_object(factory);
    }

    // ===== 캔버스 생성 =====

    /// 새 캔버스 생성 (수수료 징수)
    public entry fun create_canvas(
        factory: &mut Factory,
        title: vector<u8>,
        description: vector<u8>,
        payment: Coin<SUI>,
        clock: &Clock,
        ctx: &mut TxContext
    ) {
        // 수수료 검증 및 징수
        economics::validate_create_fee(&payment);
        economics::collect_create_fee(&mut factory.treasury, payment);
        
        let sender = tx_context::sender(ctx);
        
        // 캔버스 생성 및 공유
        canvas::create_and_share_canvas(
            std::string::utf8(title),
            std::string::utf8(description),
            sender,
            clock,
            ctx
        );
        
        // 통계 업데이트
        factory.total_canvases = factory.total_canvases + 1;
    }

    /// 캔버스 완성 통계 업데이트
    public fun record_canvas_completion(factory: &mut Factory) {
        factory.completed_canvases = factory.completed_canvases + 1;
    }

    /// 거래량 통계 업데이트
    public fun record_transaction_volume(factory: &mut Factory, amount: u64) {
        factory.total_volume = factory.total_volume + amount;
    }

    // ===== 팩토리 정보 조회 =====

    /// 팩토리 기본 통계 조회
    public fun get_factory_stats(factory: &Factory): (u64, u64, u64, u64) {
        (
            factory.total_canvases,
            factory.completed_canvases, 
            factory.total_volume,
            coin::value(&factory.treasury)
        )
    }

    /// 생성된 총 캔버스 수
    public fun get_total_canvases(factory: &Factory): u64 {
        factory.total_canvases
    }

    /// 완성된 캔버스 수
    public fun get_completed_canvases(factory: &Factory): u64 {
        factory.completed_canvases
    }

    /// 진행중인 캔버스 수
    public fun get_active_canvases(factory: &Factory): u64 {
        factory.total_canvases - factory.completed_canvases
    }

    /// 총 거래량
    public fun get_total_volume(factory: &Factory): u64 {
        factory.total_volume
    }

    /// Treasury 잔액
    public fun get_treasury_balance(factory: &Factory): u64 {
        coin::value(&factory.treasury)
    }

    /// 완성률 계산
    public fun get_completion_rate(factory: &Factory): u8 {
        if (factory.total_canvases == 0) {
            0
        } else {
            ((factory.completed_canvases * 100) / factory.total_canvases) as u8
        }
    }

    /// 평균 거래량 계산
    public fun get_average_transaction_volume(factory: &Factory): u64 {
        if (factory.completed_canvases == 0) {
            0
        } else {
            factory.total_volume / factory.completed_canvases
        }
    }

    // ===== 관리자 함수들 =====

    /// Treasury 출금 (관리자 전용)
    public fun withdraw_treasury(
        factory: &mut Factory,
        amount: u64,
        recipient: address,
        ctx: &mut TxContext
    ) {
        // 실제 구현에서는 관리자 권한 체크 필요
        assert!(coin::value(&factory.treasury) >= amount, 0);
        
        let withdrawn = coin::split(&mut factory.treasury, amount, ctx);
        transfer::public_transfer(withdrawn, recipient);
    }

    /// 팩토리 설정 업데이트 (관리자 전용)
    public fun update_factory_settings(factory: &mut Factory, _new_settings: vector<u8>) {
        // 실제 구현에서는 관리자 권한 체크 및 설정 적용
        // 예: 수수료율 변경, 경매 시간 변경 등
        factory.created_at = factory.created_at; // placeholder
    }

    // ===== 플랫폼 수수료 관리 =====

    /// 플랫폼 수수료 추가 (경매 정산 시 호출)
    public fun add_platform_fee(factory: &mut Factory, fee: Coin<SUI>) {
        coin::join(&mut factory.treasury, fee);
    }

    /// 수수료 분할 (특정 용도로 사용)
    public fun split_treasury(
        factory: &mut Factory,
        amount: u64,
        ctx: &mut TxContext
    ): Coin<SUI> {
        assert!(coin::value(&factory.treasury) >= amount, 0);
        coin::split(&mut factory.treasury, amount, ctx)
    }

    // ===== 분석 함수들 =====

    /// 일일 생성률 예측 (간단한 계산)
    public fun estimate_daily_creation_rate(factory: &Factory, days_since_launch: u64): u64 {
        if (days_since_launch == 0) {
            0
        } else {
            factory.total_canvases / days_since_launch
        }
    }

    /// 플랫폼 건전성 점수 계산 (0-100)
    public fun calculate_platform_health_score(factory: &Factory): u8 {
        let completion_rate = get_completion_rate(factory);
        let has_volume = if (factory.total_volume > 0) { 25 } else { 0 };
        let has_canvases = if (factory.total_canvases > 0) { 25 } else { 0 };
        let treasury_health = if (coin::value(&factory.treasury) > 1_000_000_000) { 25 } else { 10 }; // 1 SUI 이상
        
        completion_rate / 4 + has_volume + has_canvases + treasury_health
    }

    // ===== 이벤트 통계 =====

    /// 최근 활동 체크 (간접적)
    public fun has_recent_activity(factory: &Factory, threshold: u64): bool {
        // 실제로는 최근 생성 시간을 추적해야 함
        factory.total_canvases > threshold
    }

    /// 성장률 계산 (간단한 버전)
    public fun calculate_growth_metrics(factory: &Factory): (u64, u64, u64) {
        // 실제로는 시계열 데이터가 필요
        // 현재는 누적 데이터만 반환
        (
            factory.total_canvases,
            factory.completed_canvases,
            factory.total_volume
        )
    }

    // ===== 상수 접근자 =====

    public fun create_fee(): u64 {
        economics::create_fee()
    }

    public fun platform_fee_percent(): u8 {
        economics::platform_fee_percent()
    }

    // ===== 테스트 헬퍼 함수들 =====

    #[test_only]
    /// 테스트용 팩토리 초기화
    public fun init_for_testing(ctx: &mut TxContext) {
        init(ctx);
    }

    #[test_only]
    /// 테스트용 팩토리 생성
    public fun create_test_factory(ctx: &mut TxContext): Factory {
        Factory {
            id: object::new(ctx),
            treasury: coin::zero<SUI>(ctx),
            total_canvases: 0,
            completed_canvases: 0,
            total_volume: 0,
            created_at: 1000000,
        }
    }

    #[test_only]
    /// 테스트용 통계 설정
    public fun set_test_stats(
        factory: &mut Factory,
        total: u64,
        completed: u64,
        volume: u64
    ) {
        factory.total_canvases = total;
        factory.completed_canvases = completed;
        factory.total_volume = volume;
    }

    #[test_only]
    /// 테스트용 Treasury에 코인 추가
    public fun add_test_treasury(factory: &mut Factory, amount: u64, ctx: &mut TxContext) {
        let test_coin = coin::mint_for_testing<SUI>(amount, ctx);
        coin::join(&mut factory.treasury, test_coin);
    }

    #[test_only]
    /// 테스트용 Factory 소멸
    public fun destroy_test_factory(factory: Factory) {
        let Factory { 
            id, 
            treasury, 
            total_canvases: _, 
            completed_canvases: _, 
            total_volume: _, 
            created_at: _ 
        } = factory;
        object::delete(id);
        coin::destroy_for_testing(treasury);
    }
}