/// NFT 발행 및 관리 모듈
module pixel_art::nft {
    use std::string::{Self, String};
    use std::vector;
    use std::ascii;
    use sui::object::{Self, ID, UID};
    use sui::tx_context::TxContext;
    use sui::transfer;
    use sui::url::{Self, Url};
    use sui::clock::{Self, Clock};
    use pixel_art::events;
    use pixel_art::utils;

    // ===== NFT 구조체 =====
    
    /// 픽셀 아트 NFT
    public struct PixelArtNFT has key, store {
        id: UID,
        /// 원본 캔버스 ID
        canvas_id: ID,
        /// NFT 제목
        title: String,
        /// NFT 설명
        description: String,
        /// 이미지 URL (IPFS 등)
        image_url: Url,
        /// 픽셀 데이터의 해시값 (무결성 검증용)
        pixel_hash: vector<u8>,
        /// 원래 캔버스 제안자
        proposer: address,
        /// 기여자 목록
        contributors: vector<address>,
        /// 총 픽셀 수
        total_pixels: u32,
        /// NFT 발행 시간
        mint_time: u64,
        /// 완성된 시간
        completion_time: u64,
    }

    // ===== NFT 메타데이터 =====
    
    /// NFT 메타데이터 정보
    public struct NFTMetadata has drop {
        title: String,
        description: String,
        image_url: String,
        attributes: vector<NFTAttribute>,
        properties: NFTProperties,
    }

    /// NFT 속성
    public struct NFTAttribute has drop, store {
        trait_type: String,
        value: String,
    }

    /// NFT 속성들
    public struct NFTProperties has drop, store {
        canvas_size: String,
        total_pixels: String,
        contributors_count: String,
        completion_time: String,
        pixel_hash: String,
    }

    // ===== NFT 발행 함수 =====

    /// 픽셀 아트 NFT 발행
    public fun mint_pixel_art_nft(
        canvas_id: ID,
        title: String,
        description: String,
        colors: &vector<u32>,
        proposer: address,
        contributors: vector<address>,
        completion_time: u64,
        recipient: address,
        clock: &Clock,
        ctx: &mut TxContext
    ): PixelArtNFT {
        let pixel_hash = utils::generate_pixel_hash(colors);
        let mint_time = clock::timestamp_ms(clock);
        
        // 임시 이미지 URL (실제로는 IPFS에 업로드된 URL 사용)
        let image_url = generate_placeholder_image_url(&pixel_hash);

        let nft = PixelArtNFT {
            id: object::new(ctx),
            canvas_id,
            title,
            description,
            image_url,
            pixel_hash,
            proposer,
            contributors,
            total_pixels: utils::total_pixels(),
            mint_time,
            completion_time,
        };

        // NFT 발행 이벤트 발생
        events::emit_nft_minted(
            object::id(&nft),
            canvas_id,
            recipient,
            title,
            pixel_hash,
            mint_time
        );

        nft
    }

    /// NFT를 수신자에게 전송
    public fun transfer_nft(nft: PixelArtNFT, recipient: address) {
        transfer::public_transfer(nft, recipient);
    }

    /// NFT 발행 및 전송을 한 번에 처리
    public fun mint_and_transfer(
        canvas_id: ID,
        title: String,
        description: String,
        colors: &vector<u32>,
        proposer: address,
        contributors: vector<address>,
        completion_time: u64,
        recipient: address,
        clock: &Clock,
        ctx: &mut TxContext
    ): ID {
        let nft = mint_pixel_art_nft(
            canvas_id,
            title,
            description,
            colors,
            proposer,
            contributors,
            completion_time,
            recipient,
            clock,
            ctx
        );
        
        let nft_id = object::id(&nft);
        transfer_nft(nft, recipient);
        nft_id
    }

    // ===== 메타데이터 생성 =====

    /// NFT 메타데이터 생성
    public fun generate_metadata(
        nft: &PixelArtNFT,
        image_url: String
    ): NFTMetadata {
        let mut attributes = vector::empty<NFTAttribute>();
        
        // 기본 속성들 추가
        vector::push_back(&mut attributes, NFTAttribute {
            trait_type: string::utf8(b"Canvas Size"),
            value: string::utf8(b"24x24"),
        });
        
        vector::push_back(&mut attributes, NFTAttribute {
            trait_type: string::utf8(b"Contributors"),
            value: u64_to_string(vector::length(&nft.contributors)),
        });
        
        vector::push_back(&mut attributes, NFTAttribute {
            trait_type: string::utf8(b"Total Pixels"),
            value: u32_to_string(nft.total_pixels),
        });

        vector::push_back(&mut attributes, NFTAttribute {
            trait_type: string::utf8(b"Type"),
            value: string::utf8(b"Collaborative Pixel Art"),
        });

        let properties = NFTProperties {
            canvas_size: string::utf8(b"24x24"),
            total_pixels: u32_to_string(nft.total_pixels),
            contributors_count: u64_to_string(vector::length(&nft.contributors)),
            completion_time: u64_to_string(nft.completion_time),
            pixel_hash: string::utf8(*ascii::as_bytes(&vector_to_hex_string(&nft.pixel_hash))),
        };

        NFTMetadata {
            title: nft.title,
            description: nft.description,
            image_url,
            attributes,
            properties,
        }
    }

    // ===== 이미지 URL 생성 =====

    /// 플레이스홀더 이미지 URL 생성
    fun generate_placeholder_image_url(pixel_hash: &vector<u8>): Url {
        // 실제로는 IPFS나 다른 분산 스토리지에 업로드된 URL 사용
        let hash_hex = vector_to_hex_string(pixel_hash);
        let mut url_string = ascii::string(b"https://ipfs.io/ipfs/");
        ascii::append(&mut url_string, hash_hex);
        url::new_unsafe(url_string)
    }

    /// IPFS URL 생성
    public fun generate_ipfs_url(ipfs_hash: String): Url {
        let mut url_string = ascii::string(b"https://ipfs.io/ipfs/");
        ascii::append(&mut url_string, ascii::string(*string::as_bytes(&ipfs_hash)));
        url::new_unsafe(url_string)
    }

    /// 커스텀 이미지 URL 설정
    public fun set_image_url(nft: &mut PixelArtNFT, new_url: Url) {
        nft.image_url = new_url;
    }

    // ===== 정보 조회 함수들 =====

    public fun get_canvas_id(nft: &PixelArtNFT): ID {
        nft.canvas_id
    }

    public fun get_title(nft: &PixelArtNFT): String {
        nft.title
    }

    public fun get_description(nft: &PixelArtNFT): String {
        nft.description
    }

    public fun get_image_url(nft: &PixelArtNFT): Url {
        nft.image_url
    }

    public fun get_pixel_hash(nft: &PixelArtNFT): vector<u8> {
        nft.pixel_hash
    }

    public fun get_proposer(nft: &PixelArtNFT): address {
        nft.proposer
    }

    public fun get_contributors(nft: &PixelArtNFT): vector<address> {
        nft.contributors
    }

    public fun get_total_pixels(nft: &PixelArtNFT): u32 {
        nft.total_pixels
    }

    public fun get_mint_time(nft: &PixelArtNFT): u64 {
        nft.mint_time
    }

    public fun get_completion_time(nft: &PixelArtNFT): u64 {
        nft.completion_time
    }

    public fun get_contributors_count(nft: &PixelArtNFT): u64 {
        vector::length(&nft.contributors)
    }

    // ===== 픽셀 데이터 검증 =====

    /// NFT의 픽셀 해시와 주어진 색상 데이터 검증
    public fun verify_pixel_data(nft: &PixelArtNFT, colors: &vector<u32>): bool {
        let computed_hash = utils::generate_pixel_hash(colors);
        nft.pixel_hash == computed_hash
    }

    /// NFT가 특정 기여자를 포함하는지 확인
    public fun has_contributor(nft: &PixelArtNFT, contributor: address): bool {
        vector::contains(&nft.contributors, &contributor)
    }

    // ===== 유틸리티 함수들 =====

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

    /// u64를 문자열로 변환
    fun u64_to_string(value: u64): String {
        if (value == 0) {
            return string::utf8(b"0")
        };

        let mut digits = vector::empty<u8>();
        let mut num = value;
        
        while (num > 0) {
            let digit = ((num % 10) as u8) + 48;
            vector::push_back(&mut digits, digit);
            num = num / 10;
        };
        
        vector::reverse(&mut digits);
        string::utf8(digits)
    }

    /// 바이트 벡터를 16진수 문자열로 변환
    fun vector_to_hex_string(bytes: &vector<u8>): ascii::String {
        let hex_chars = b"0123456789abcdef";
        let mut result = vector::empty<u8>();
        let mut i = 0;
        let len = vector::length(bytes);
        
        while (i < len) {
            let byte = *vector::borrow(bytes, i);
            let high = (byte >> 4) & 0x0F;
            let low = byte & 0x0F;
            
            vector::push_back(&mut result, *vector::borrow(&hex_chars, (high as u64)));
            vector::push_back(&mut result, *vector::borrow(&hex_chars, (low as u64)));
            i = i + 1;
        };
        
        ascii::string(result)
    }

    // ===== 관리자 함수들 (향후 확장용) =====

    /// NFT 제목 업데이트 (소유자만 가능)
    public fun update_title(nft: &mut PixelArtNFT, new_title: String) {
        nft.title = new_title;
    }

    /// NFT 설명 업데이트 (소유자만 가능)
    public fun update_description(nft: &mut PixelArtNFT, new_description: String) {
        nft.description = new_description;
    }

    // ===== 테스트 헬퍼 함수들 =====

    #[test_only]
    /// 테스트용 NFT 생성
    public fun create_test_nft(
        canvas_id: ID,
        title: String,
        recipient: address,
        ctx: &mut TxContext
    ): PixelArtNFT {
        let colors = utils::create_test_colors(576);
        let contributors = vector::empty<address>();
        vector::push_back(&mut contributors, recipient);
        
        mint_pixel_art_nft(
            canvas_id,
            title,
            string::utf8(b"Test NFT"),
            &colors,
            recipient,
            contributors,
            utils::test_timestamp(),
            recipient,
            &clock::create_for_testing(ctx),
            ctx
        )
    }

    #[test_only]
    /// 테스트용 메타데이터 생성
    public fun create_test_metadata(): NFTMetadata {
        let attributes = vector::empty<NFTAttribute>();
        let properties = NFTProperties {
            canvas_size: string::utf8(b"8x8"),
            total_pixels: string::utf8(b"64"),
            contributors_count: string::utf8(b"1"),
            completion_time: string::utf8(b"1000000"),
            pixel_hash: string::utf8(b"abcd1234"),
        };

        NFTMetadata {
            title: string::utf8(b"Test NFT"),
            description: string::utf8(b"Test Description"),
            image_url: string::utf8(b"https://test.com/image.png"),
            attributes,
            properties,
        }
    }
}