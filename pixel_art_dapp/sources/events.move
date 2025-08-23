/// 모든 이벤트 정의 모듈
module pixel_art::events {
    use std::string::String;
    use std::option::Option;
    use sui::object::ID;
    use sui::event;

    // ===== 캔버스 관련 이벤트 =====

    /// 픽셀이 칠해졌을 때 발생
    public struct PixelPaintedEvent has copy, drop {
        canvas_id: ID,
        painter: address,
        x: u8,
        y: u8,
        color: u32,
        pixel_count: u32,
        timestamp: u64,
    }

    /// 캔버스가 완성되었을 때 발생
    public struct CanvasCompletedEvent has copy, drop {
        canvas_id: ID,
        title: String,
        proposer: address,
        total_contributors: u64,
        completion_time: u64,
    }

    /// 새 캔버스가 생성되었을 때 발생
    public struct CanvasCreatedEvent has copy, drop {
        canvas_id: ID,
        title: String,
        description: String,
        proposer: address,
        creation_time: u64,
    }

    /// Canvas 소유권이 이전되었을 때 발생
    public struct CanvasTransferredEvent has copy, drop {
        canvas_id: ID,
        new_owner: address,
        transfer_time: u64,
    }

    // ===== 경매 관련 이벤트 =====

    /// 경매가 시작되었을 때 발생
    public struct AuctionStartedEvent has copy, drop {
        canvas_id: ID,
        start_time: u64,
        end_time: u64,
    }

    /// 새로운 입찰이 들어왔을 때 발생
    public struct BidPlacedEvent has copy, drop {
        canvas_id: ID,
        bidder: address,
        amount: u64,
        previous_bidder: Option<address>,
        previous_amount: u64,
        timestamp: u64,
    }

    /// 경매가 정산되었을 때 발생
    public struct AuctionSettledEvent has copy, drop {
        canvas_id: ID,
        winner: address,
        final_amount: u64,
        nft_id: ID,
        settlement_time: u64,
    }

    // ===== NFT 관련 이벤트 =====

    /// NFT가 발행되었을 때 발생
    public struct NFTMintedEvent has copy, drop {
        nft_id: ID,
        canvas_id: ID,
        recipient: address,
        title: String,
        pixel_hash: vector<u8>,
        mint_time: u64,
    }

    // ===== 경제 관련 이벤트 =====

    /// 수익이 분배되었을 때 발생
    public struct RevenueDistributedEvent has copy, drop {
        canvas_id: ID,
        total_amount: u64,
        platform_fee: u64,
        proposer_fee: u64,
        contributors_share: u64,
        contributors_count: u64,
    }

    /// 개별 기여자에게 수익이 지급되었을 때 발생
    public struct ContributorPaidEvent has copy, drop {
        canvas_id: ID,
        contributor: address,
        pixel_count: u32,
        amount: u64,
    }

    // ===== 이벤트 발생 함수들 =====

    public fun emit_pixel_painted(
        canvas_id: ID,
        painter: address,
        x: u8,
        y: u8,
        color: u32,
        pixel_count: u32,
        timestamp: u64,
    ) {
        event::emit(PixelPaintedEvent {
            canvas_id,
            painter,
            x,
            y,
            color,
            pixel_count,
            timestamp,
        });
    }

    public fun emit_canvas_completed(
        canvas_id: ID,
        title: String,
        proposer: address,
        total_contributors: u64,
        completion_time: u64,
    ) {
        event::emit(CanvasCompletedEvent {
            canvas_id,
            title,
            proposer,
            total_contributors,
            completion_time,
        });
    }

    public fun emit_canvas_created(
        canvas_id: ID,
        title: String,
        description: String,
        proposer: address,
        creation_time: u64,
    ) {
        event::emit(CanvasCreatedEvent {
            canvas_id,
            title,
            description,
            proposer,
            creation_time,
        });
    }

    public fun emit_canvas_transferred(
        canvas_id: ID,
        new_owner: address,
        transfer_time: u64,
    ) {
        event::emit(CanvasTransferredEvent {
            canvas_id,
            new_owner,
            transfer_time,
        });
    }

    public fun emit_auction_started(
        canvas_id: ID,
        start_time: u64,
        end_time: u64,
    ) {
        event::emit(AuctionStartedEvent {
            canvas_id,
            start_time,
            end_time,
        });
    }

    public fun emit_bid_placed(
        canvas_id: ID,
        bidder: address,
        amount: u64,
        previous_bidder: Option<address>,
        previous_amount: u64,
        timestamp: u64,
    ) {
        event::emit(BidPlacedEvent {
            canvas_id,
            bidder,
            amount,
            previous_bidder,
            previous_amount,
            timestamp,
        });
    }

    public fun emit_auction_settled(
        canvas_id: ID,
        winner: address,
        final_amount: u64,
        nft_id: ID,
        settlement_time: u64,
    ) {
        event::emit(AuctionSettledEvent {
            canvas_id,
            winner,
            final_amount,
            nft_id,
            settlement_time,
        });
    }

    public fun emit_nft_minted(
        nft_id: ID,
        canvas_id: ID,
        recipient: address,
        title: String,
        pixel_hash: vector<u8>,
        mint_time: u64,
    ) {
        event::emit(NFTMintedEvent {
            nft_id,
            canvas_id,
            recipient,
            title,
            pixel_hash,
            mint_time,
        });
    }

    public fun emit_revenue_distributed(
        canvas_id: ID,
        total_amount: u64,
        platform_fee: u64,
        proposer_fee: u64,
        contributors_share: u64,
        contributors_count: u64,
    ) {
        event::emit(RevenueDistributedEvent {
            canvas_id,
            total_amount,
            platform_fee,
            proposer_fee,
            contributors_share,
            contributors_count,
        });
    }

    public fun emit_contributor_paid(
        canvas_id: ID,
        contributor: address,
        pixel_count: u32,
        amount: u64,
    ) {
        event::emit(ContributorPaidEvent {
            canvas_id,
            contributor,
            pixel_count,
            amount,
        });
    }
}