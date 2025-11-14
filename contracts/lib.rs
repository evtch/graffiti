#![cfg_attr(not(feature = "std"), no_std, no_main)]

#[ink::contract]
mod graffiti_wall {
    use ink::prelude::string::String;
    use ink::prelude::vec::Vec;
    use ink::storage::Mapping;

    #[derive(Debug, Clone, scale::Encode, scale::Decode)]
    #[cfg_attr(feature = "std", derive(scale_info::TypeInfo, ink::storage::traits::StorageLayout))]
    pub enum ToolType {
        SprayCan,
        WideMarker,
        RegularMarker,
    }

    #[derive(Debug, Clone, scale::Encode, scale::Decode)]
    #[cfg_attr(feature = "std", derive(scale_info::TypeInfo, ink::storage::traits::StorageLayout))]
    pub struct Color {
        pub r: u8,
        pub g: u8,
        pub b: u8,
    }

    #[derive(Debug, Clone, scale::Encode, scale::Decode)]
    #[cfg_attr(feature = "std", derive(scale_info::TypeInfo, ink::storage::traits::StorageLayout))]
    pub struct GraffitiMessage {
        pub author: AccountId,
        pub tool: ToolType,
        pub size: u8,
        pub color: Color,
        pub content: Vec<u8>,
        pub x: u32,
        pub y: u32,
        pub timestamp: Timestamp,
        pub expiry_time: Timestamp,
    }

    #[derive(Debug, Clone, scale::Encode, scale::Decode)]
    #[cfg_attr(feature = "std", derive(scale_info::TypeInfo, ink::storage::traits::StorageLayout))]
    pub struct Wall {
        pub owner: AccountId,
        pub token_id: u128,
        pub minted_at: Timestamp,
        pub metadata: String,
    }

    #[ink(storage)]
    pub struct GraffitiWall {
        messages: Mapping<u128, GraffitiMessage>,
        walls: Mapping<u128, Wall>,
        message_counter: u128,
        wall_counter: u128,
        active_messages: Vec<u128>,
        message_expiry_duration: Timestamp,
        // New fields for graffiti sessions
        session_counter: u32,
        active_sessions: Mapping<u32, AccountId>,
    }

    #[ink(event)]
    pub struct MessageCreated {
        #[ink(topic)]
        author: AccountId,
        message_id: u128,
        tool: ToolType,
        size: u8,
        color: Color,
        content: Vec<u8>,
        position: (u32, u32),
        timestamp: Timestamp,
        expiry_time: Timestamp,
    }

    #[ink(event)]
    pub struct MessageExpired {
        message_id: u128,
        author: AccountId,
    }

    #[ink(event)]
    pub struct WallMinted {
        #[ink(topic)]
        owner: AccountId,
        wall_id: u128,
        token_id: u128,
        metadata: String,
        timestamp: Timestamp,
    }

    /// Event for text graffiti placement
    #[ink(event)]
    pub struct TextGraffiti {
        #[ink(topic)]
        message_id: u128,
        #[ink(topic)]
        artist: AccountId,
        text_content: String,
        font_style: String, // bubble, wildstyle, stencil, marker, spray, block
        color: u32,         // RGB hex value
        size: u16,          // Font size
        position_x: u16,    // X coordinate
        position_y: u16,    // Y coordinate
        rotation: i16,      // Rotation in degrees
        timestamp: Timestamp,
        expires_at: Timestamp,
    }

    /// Event for completed graffiti artwork
    #[ink(event)]
    pub struct GraffitiCompleted {
        #[ink(topic)]
        session_id: u32,
        #[ink(topic)]
        artist: AccountId,
        ipfs_hash: String,      // Full image stored on IPFS
        thumbnail_hash: String, // Small preview image
        stroke_count: u32,      // Total strokes in artwork
        created_at: Timestamp,  // Creation timestamp
        expires_at: Timestamp,  // 72-hour expiry
    }

    #[derive(Debug, PartialEq, Eq, scale::Encode, scale::Decode)]
    #[cfg_attr(feature = "std", derive(scale_info::TypeInfo))]
    pub enum Error {
        MessageNotFound,
        MessageExpired,
        InvalidSize,
        InvalidPosition,
        ContentTooLarge,
        WallNotFound,
    }

    pub type Result<T> = core::result::Result<T, Error>;

    impl GraffitiWall {
        #[ink(constructor)]
        pub fn new() -> Self {
            Self {
                messages: Mapping::default(),
                walls: Mapping::default(),
                message_counter: 0,
                wall_counter: 0,
                active_messages: Vec::new(),
                message_expiry_duration: 259_200_000, // 72 hours in milliseconds
                session_counter: 0,
                active_sessions: Mapping::default(),
            }
        }

        #[ink(message)]
        pub fn create_message(
            &mut self,
            tool: ToolType,
            size: u8,
            color: Color,
            content: Vec<u8>,
            x: u32,
            y: u32,
        ) -> Result<u128> {
            let caller = self.env().caller();
            let timestamp = self.env().block_timestamp();

            if size == 0 || size > 100 {
                return Err(Error::InvalidSize);
            }

            if content.len() > 10_000 {
                return Err(Error::ContentTooLarge);
            }

            if x > 10_000 || y > 10_000 {
                return Err(Error::InvalidPosition);
            }

            let message_id = self.message_counter;
            self.message_counter = self.message_counter.saturating_add(1);

            let expiry_time = timestamp.saturating_add(self.message_expiry_duration);

            let message = GraffitiMessage {
                author: caller,
                tool: tool.clone(),
                size,
                color: color.clone(),
                content: content.clone(),
                x,
                y,
                timestamp,
                expiry_time,
            };

            self.messages.insert(message_id, &message);
            self.active_messages.push(message_id);

            self.env().emit_event(MessageCreated {
                author: caller,
                message_id,
                tool,
                size,
                color,
                content,
                position: (x, y),
                timestamp,
                expiry_time,
            });

            self.cleanup_expired_messages();

            Ok(message_id)
        }

        #[ink(message)]
        pub fn get_message(&self, message_id: u128) -> Result<GraffitiMessage> {
            self.messages
                .get(message_id)
                .ok_or(Error::MessageNotFound)
        }

        #[ink(message)]
        pub fn get_active_messages(&self) -> Vec<u128> {
            let current_time = self.env().block_timestamp();
            self.active_messages
                .iter()
                .filter(|&&id| {
                    if let Some(msg) = self.messages.get(id) {
                        msg.expiry_time > current_time
                    } else {
                        false
                    }
                })
                .cloned()
                .collect()
        }

        #[ink(message)]
        pub fn mint_wall(&mut self, metadata: String) -> Result<u128> {
            let caller = self.env().caller();
            let timestamp = self.env().block_timestamp();

            let wall_id = self.wall_counter;
            let token_id = wall_id;
            self.wall_counter = self.wall_counter.saturating_add(1);

            let wall = Wall {
                owner: caller,
                token_id,
                minted_at: timestamp,
                metadata: metadata.clone(),
            };

            self.walls.insert(wall_id, &wall);

            self.env().emit_event(WallMinted {
                owner: caller,
                wall_id,
                token_id,
                metadata,
                timestamp,
            });

            Ok(wall_id)
        }

        #[ink(message)]
        pub fn get_wall(&self, wall_id: u128) -> Result<Wall> {
            self.walls
                .get(wall_id)
                .ok_or(Error::WallNotFound)
        }

        #[ink(message)]
        pub fn cleanup_expired_messages(&mut self) {
            let current_time = self.env().block_timestamp();
            let mut expired_ids = Vec::new();

            for &message_id in &self.active_messages {
                if let Some(message) = self.messages.get(message_id) {
                    if message.expiry_time <= current_time {
                        expired_ids.push(message_id);

                        self.env().emit_event(MessageExpired {
                            message_id,
                            author: message.author,
                        });
                    }
                }
            }

            self.active_messages.retain(|id| !expired_ids.contains(id));
        }

        #[ink(message)]
        pub fn get_expiry_duration(&self) -> Timestamp {
            self.message_expiry_duration
        }

        /// Start a new graffiti session
        #[ink(message)]
        pub fn start_graffiti_session(&mut self) -> u32 {
            let caller = self.env().caller();
            let session_id = self.session_counter;
            self.session_counter = self.session_counter.saturating_add(1);

            self.active_sessions.insert(session_id, &caller);
            session_id
        }

        /// Place text graffiti on the wall
        #[ink(message)]
        pub fn place_text_graffiti(
            &mut self,
            text_content: String,
            font_style: String,
            color: u32,
            size: u16,
            position_x: u16,
            position_y: u16,
            rotation: i16,
        ) -> Result<u128> {
            let caller = self.env().caller();
            let timestamp = self.env().block_timestamp();

            // Validate input
            if text_content.len() > 100 {
                return Err(Error::ContentTooLarge);
            }

            if size == 0 || size > 200 {
                return Err(Error::InvalidSize);
            }

            if position_x > 2000 || position_y > 2000 {
                return Err(Error::InvalidPosition);
            }

            let message_id = self.message_counter;
            self.message_counter = self.message_counter.saturating_add(1);

            let expires_at = timestamp.saturating_add(self.message_expiry_duration);

            // Create legacy message for compatibility
            let legacy_message = GraffitiMessage {
                author: caller,
                tool: ToolType::RegularMarker,
                size: size as u8,
                color: Color {
                    r: ((color >> 16) & 0xFF) as u8,
                    g: ((color >> 8) & 0xFF) as u8,
                    b: (color & 0xFF) as u8,
                },
                content: text_content.as_bytes().to_vec(),
                x: position_x as u32,
                y: position_y as u32,
                timestamp,
                expiry_time: expires_at,
            };

            self.messages.insert(message_id, &legacy_message);
            self.active_messages.push(message_id);

            // Emit new text graffiti event
            self.env().emit_event(TextGraffiti {
                message_id,
                artist: caller,
                text_content,
                font_style,
                color,
                size,
                position_x,
                position_y,
                rotation,
                timestamp,
                expires_at,
            });

            self.cleanup_expired_messages();

            Ok(message_id)
        }

        /// Complete graffiti session and store final artwork
        #[ink(message)]
        pub fn complete_graffiti(
            &mut self,
            session_id: u32,
            ipfs_hash: String,
            thumbnail_hash: String,
            stroke_count: u32,
        ) -> Result<()> {
            let caller = self.env().caller();
            let timestamp = self.env().block_timestamp();

            // Verify session belongs to caller
            if let Some(session_owner) = self.active_sessions.get(session_id) {
                if session_owner != caller {
                    return Err(Error::MessageNotFound);
                }
            } else {
                return Err(Error::MessageNotFound);
            }

            let expires_at = timestamp.saturating_add(self.message_expiry_duration);

            self.env().emit_event(GraffitiCompleted {
                session_id,
                artist: caller,
                ipfs_hash,
                thumbnail_hash,
                stroke_count,
                created_at: timestamp,
                expires_at,
            });

            // Remove session as it's now completed
            self.active_sessions.remove(session_id);

            Ok(())
        }

        /// Get current session counter
        #[ink(message)]
        pub fn get_session_counter(&self) -> u32 {
            self.session_counter
        }
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        #[ink::test]
        fn create_message_works() {
            let mut contract = GraffitiWall::new();
            let content = b"Hello Graffiti!".to_vec();

            let result = contract.create_message(
                ToolType::SprayCan,
                50,
                Color { r: 255, g: 0, b: 0 },
                content,
                100,
                200,
            );

            assert!(result.is_ok());
            assert_eq!(result.unwrap(), 0);
        }

        #[ink::test]
        fn get_message_works() {
            let mut contract = GraffitiWall::new();
            let content = b"Test Message".to_vec();

            let message_id = contract.create_message(
                ToolType::RegularMarker,
                25,
                Color { r: 0, g: 255, b: 0 },
                content.clone(),
                50,
                75,
            ).unwrap();

            let retrieved = contract.get_message(message_id).unwrap();
            assert_eq!(retrieved.content, content);
            assert_eq!(retrieved.size, 25);
        }

        #[ink::test]
        fn mint_wall_works() {
            let mut contract = GraffitiWall::new();
            let metadata = String::from("ipfs://QmTest123");

            let wall_id = contract.mint_wall(metadata.clone()).unwrap();
            let wall = contract.get_wall(wall_id).unwrap();

            assert_eq!(wall.metadata, metadata);
            assert_eq!(wall.token_id, wall_id);
        }

        #[ink::test]
        fn invalid_size_rejected() {
            let mut contract = GraffitiWall::new();

            let result = contract.create_message(
                ToolType::SprayCan,
                0,
                Color { r: 255, g: 255, b: 255 },
                b"Test".to_vec(),
                100,
                100,
            );

            assert_eq!(result, Err(Error::InvalidSize));
        }
    }
}