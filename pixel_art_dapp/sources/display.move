/// Canvas Display Standard 설정
module pixel_art::display {
    use std::string::{Self};
    use sui::display;
    use sui::package::{Self, Publisher};
    use sui::tx_context;
    use pixel_art::canvas::Canvas;

    // ===== Display 설정 =====

    /// Canvas용 Display 객체 생성
    public fun create_canvas_display(
        publisher: &Publisher,
        ctx: &mut tx_context::TxContext
    ): display::Display<Canvas> {
        let keys = vector[
            string::utf8(b"name"),
            string::utf8(b"description"), 
            string::utf8(b"image_url"),
            string::utf8(b"project_url"),
            string::utf8(b"creator"),
        ];

        let values = vector[
            // 이름: 캔버스 제목
            string::utf8(b"{title}"),
            // 설명: 기본 설명 + 기여자 정보
            string::utf8(b"{description} - Collaborative Pixel Art with {contributors_count} contributors"),
            // 이미지: SVG data URL (완성된 경우에만)
            string::utf8(b"data:image/svg+xml;charset=utf-8,{svg_data}"),
            // 프로젝트 URL
            string::utf8(b"https://pixelart.sui"),
            // 창작자
            string::utf8(b"{proposer}"),
        ];

        let mut display_obj = display::new_with_fields<Canvas>(
            publisher,
            keys,
            values,
            ctx
        );

        // 추가 속성들
        display::add(&mut display_obj, string::utf8(b"canvas_size"), string::utf8(b"8x8"));
        display::add(&mut display_obj, string::utf8(b"total_pixels"), string::utf8(b"64"));
        display::add(&mut display_obj, string::utf8(b"pixel_count"), string::utf8(b"{pixel_count}"));
        display::add(&mut display_obj, string::utf8(b"completion_status"), string::utf8(b"{is_completed}"));
        display::add(&mut display_obj, string::utf8(b"canvas_id"), string::utf8(b"{id}"));

        display_obj
    }

    /// Display 업데이트 및 커밋
    public entry fun update_display(
        display_obj: &mut display::Display<Canvas>
    ) {
        display::update_version(display_obj);
    }

    // ===== One-Time Witness =====
    
    /// One-Time Witness 구조체
    public struct DISPLAY has drop {}

    /// Display 초기화 함수 (패키지 배포시 한 번만 실행)
    fun init(otw: DISPLAY, ctx: &mut tx_context::TxContext) {
        let publisher = package::claim(otw, ctx);
        let display_obj = create_canvas_display(&publisher, ctx);
        
        // Display 객체를 공개
        sui::transfer::public_transfer(display_obj, sui::tx_context::sender(ctx));
        
        // Publisher 객체도 공개 (향후 업데이트용)
        sui::transfer::public_transfer(publisher, sui::tx_context::sender(ctx));
    }
}