/// 공통 유틸리티 함수들
module pixel_art::utils {
    use std::string::{Self, String};
    use sui::hash;
    use sui::clock::{Self, Clock};
    use sui::table::{Self, Table};

    // ===== 에러 코드 =====
    const EInvalidPixelPosition: u64 = 0;
    const ECooldownNotExpired: u64 = 1;
    const EPixelAlreadyPainted: u64 = 2;

    // ===== 상수 =====
    const CANVAS_SIZE: u32 = 8;
    const TOTAL_PIXELS: u32 = 64; 
    const COOLDOWN_MS: u64 = 10000; // 10초

    // ===== 좌표 및 인덱스 변환 =====

    /// x, y 좌표를 벡터 인덱스로 변환
    public fun coordinates_to_index(x: u8, y: u8): u64 {
        ((y as u32) * CANVAS_SIZE + (x as u32)) as u64
    }

    /// 벡터 인덱스를 x, y 좌표로 변환
    public fun index_to_coordinates(index: u64): (u8, u8) {
        let x = (index as u32) % CANVAS_SIZE;
        let y = (index as u32) / CANVAS_SIZE;
        (x as u8, y as u8)
    }

    /// 좌표가 유효한 범위인지 검증
    public fun validate_coordinates(x: u8, y: u8) {
        assert!(x < (CANVAS_SIZE as u8) && y < (CANVAS_SIZE as u8), EInvalidPixelPosition);
    }

    /// 픽셀이 이미 칠해져 있는지 검증
    public fun validate_pixel_empty(colors: &vector<u32>, index: u64) {
        assert!(*vector::borrow(colors, index) == 0, EPixelAlreadyPainted);
    }

    // ===== 쿨다운 관련 =====

    /// 쿨다운이 만료되었는지 확인
    public fun is_cooldown_expired(
        last_paint_ms: &Table<address, u64>,
        sender: address,
        current_time: u64
    ): bool {
        if (!table::contains(last_paint_ms, sender)) {
            return true
        };
        
        let last_paint = *table::borrow(last_paint_ms, sender);
        current_time >= last_paint + COOLDOWN_MS
    }

    /// 쿨다운 검증
    public fun validate_cooldown(
        last_paint_ms: &Table<address, u64>,
        sender: address,
        clock: &Clock
    ) {
        let current_time = clock::timestamp_ms(clock);
        assert!(is_cooldown_expired(last_paint_ms, sender, current_time), ECooldownNotExpired);
    }

    /// 쿨다운 업데이트
    public fun update_cooldown(
        last_paint_ms: &mut Table<address, u64>,
        sender: address,
        current_time: u64
    ) {
        if (table::contains(last_paint_ms, sender)) {
            *table::borrow_mut(last_paint_ms, sender) = current_time;
        } else {
            table::add(last_paint_ms, sender, current_time);
        };
    }

    // ===== 색상 처리 =====

    /// 색상 값 정규화 (0은 빈 픽셀로 예약, 검정색은 1로 변환)
    public fun normalize_color(color: u32): u32 {
        if (color == 0) { 1 } else { color }
    }

    /// 색상 배열을 바이트 배열로 직렬화
    public fun serialize_colors(colors: &vector<u32>): vector<u8> {
        let mut result = vector::empty<u8>();
        let mut i = 0;
        let len = vector::length(colors);
        
        while (i < len) {
            let color = *vector::borrow(colors, i);
            // u32를 4바이트로 직렬화 (빅엔디언)
            vector::push_back(&mut result, ((color >> 24) & 0xFF) as u8);
            vector::push_back(&mut result, ((color >> 16) & 0xFF) as u8);
            vector::push_back(&mut result, ((color >> 8) & 0xFF) as u8);
            vector::push_back(&mut result, (color & 0xFF) as u8);
            i = i + 1;
        };
        
        result
    }

    /// 픽셀 데이터의 해시 생성
    public fun generate_pixel_hash(colors: &vector<u32>): vector<u8> {
        let serialized = serialize_colors(colors);
        hash::keccak256(&serialized)
    }

    // ===== 기여자 관리 =====

    /// 기여자 목록을 주소 벡터로 변환
    public fun get_contributor_addresses(_contributors: &Table<address, u32>): vector<address> {
        // Table에는 keys() 함수가 없으므로 임시 구현
        // 실제로는 별도로 주소 목록을 관리하거나 다른 방법 사용
        vector::empty<address>() // 임시 빈 벡터 반환
    }

    /// 기여자 카운트 업데이트
    public fun update_contributor_count(
        contributors: &mut Table<address, u32>,
        contributor: address
    ) {
        if (table::contains(contributors, contributor)) {
            let count = table::borrow_mut(contributors, contributor);
            *count = *count + 1;
        } else {
            table::add(contributors, contributor, 1);
        };
    }

    /// 기여자의 픽셀 수 조회
    public fun get_contributor_pixels(
        contributors: &Table<address, u32>,
        contributor: address
    ): u32 {
        if (table::contains(contributors, contributor)) {
            *table::borrow(contributors, contributor)
        } else {
            0
        }
    }

    // ===== 상수 접근자 =====

    public fun canvas_size(): u32 { CANVAS_SIZE }
    public fun total_pixels(): u32 { TOTAL_PIXELS }
    public fun cooldown_ms(): u64 { COOLDOWN_MS }

    // ===== 진행률 계산 =====

    /// 캔버스 완성률 계산 (0-100)
    public fun calculate_completion_percentage(pixel_count: u32): u8 {
        ((pixel_count as u64) * 100 / (TOTAL_PIXELS as u64)) as u8
    }

    /// 캔버스가 완성되었는지 확인
    public fun is_canvas_completed(pixel_count: u32): bool {
        pixel_count >= TOTAL_PIXELS
    }

    // ===== 시간 관련 =====

    /// 현재 타임스탬프 가져오기
    public fun current_timestamp(clock: &Clock): u64 {
        clock::timestamp_ms(clock)
    }

    /// 두 시간 사이의 차이 계산
    public fun time_diff(start: u64, end: u64): u64 {
        if (end > start) { end - start } else { 0 }
    }

    // ===== 검증 헬퍼 =====

    /// 빈 색상 벡터 생성
    public fun create_empty_colors(): vector<u32> {
        let mut colors = vector::empty<u32>();
        let mut i = 0;
        while (i < TOTAL_PIXELS) {
            vector::push_back(&mut colors, 0);
            i = i + 1;
        };
        colors
    }

    /// 벡터가 올바른 크기인지 확인
    public fun validate_colors_size(colors: &vector<u32>) {
        assert!(vector::length(colors) == (TOTAL_PIXELS as u64), 0);
    }

    // ===== SVG 생성 =====

    /// 픽셀 데이터를 SVG 문자열로 변환
    public fun generate_svg(colors: &vector<u32>): String {
        
        // SVG 헤더
        let mut svg = string::utf8(b"<svg viewBox='0 0 24 24' xmlns='http://www.w3.org/2000/svg' shape-rendering='crispEdges'>");
        
        let mut y = 0;
        while (y < CANVAS_SIZE) {
            let mut x = 0;
            while (x < CANVAS_SIZE) {
                let index = y * CANVAS_SIZE + x;
                let color_value = *vector::borrow(colors, (index as u64));
                
                // 색상이 0이 아닌 경우에만 rect 추가 (투명 배경)
                if (color_value != 0) {
                    let color_hex = color_to_hex(color_value);
                    
                    // <rect x='x' y='y' width='1' height='1' fill='#color'/>
                    string::append(&mut svg, string::utf8(b"<rect x='"));
                    string::append(&mut svg, u32_to_string(x));
                    string::append(&mut svg, string::utf8(b"' y='"));
                    string::append(&mut svg, u32_to_string(y));
                    string::append(&mut svg, string::utf8(b"' width='1' height='1' fill='#"));
                    string::append(&mut svg, color_hex);
                    string::append(&mut svg, string::utf8(b"'/>"));
                };
                
                x = x + 1;
            };
            y = y + 1;
        };
        
        // SVG 끝
        string::append(&mut svg, string::utf8(b"</svg>"));
        
        svg
    }

    /// u32 색상값을 16진수 문자열로 변환
    fun color_to_hex(color: u32): String {
        let mut hex = string::utf8(b"");
        
        // RGB 값 추출
        let r = (color >> 16) & 0xFF;
        let g = (color >> 8) & 0xFF;
        let b = color & 0xFF;
        
        // 각 색상 채널을 16진수로 변환
        string::append(&mut hex, u8_to_hex(r as u8));
        string::append(&mut hex, u8_to_hex(g as u8));
        string::append(&mut hex, u8_to_hex(b as u8));
        
        hex
    }

    /// u8 값을 2자리 16진수 문자열로 변환
    fun u8_to_hex(value: u8): String {
        let hex_chars = b"0123456789ABCDEF";
        let mut result = vector::empty<u8>();
        
        let high = (value >> 4) & 0x0F;
        let low = value & 0x0F;
        
        vector::push_back(&mut result, *vector::borrow(&hex_chars, (high as u64)));
        vector::push_back(&mut result, *vector::borrow(&hex_chars, (low as u64)));
        
        string::utf8(result)
    }

    /// u32를 문자열로 변환
    fun u32_to_string(value: u32): String {
        if (value == 0) {
            return string::utf8(b"0")
        };

        let mut digits = vector::empty<u8>();
        let mut num = value;
        
        while (num > 0) {
            let digit = ((num % 10) as u8) + 48; // ASCII '0' = 48
            vector::push_back(&mut digits, digit);
            num = num / 10;
        };
        
        vector::reverse(&mut digits);
        string::utf8(digits)
    }

    /// SVG를 data URL로 변환
    public fun svg_to_data_url(svg_data: &String): String {
        let mut data_url = string::utf8(b"data:image/svg+xml;charset=utf-8,");
        string::append(&mut data_url, *svg_data);
        data_url
    }

    // ===== 테스트 헬퍼 함수들 =====

    #[test_only]
    /// 테스트용 시간 생성
    public fun test_timestamp(): u64 {
        1000000 // 임의의 테스트 타임스탬프
    }

    #[test_only]
    /// 테스트용 색상 배열 생성
    public fun create_test_colors(painted_count: u32): vector<u32> {
        let mut colors = create_empty_colors();
        let mut i = 0;
        while (i < painted_count && i < TOTAL_PIXELS) {
            *vector::borrow_mut(&mut colors, (i as u64)) = 0xFF0000 + i; // 다양한 색상
            i = i + 1;
        };
        colors
    }
}