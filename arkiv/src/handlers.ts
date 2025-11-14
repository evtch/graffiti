import { Store, EntityManager } from '@subsquid/typeorm-store';
import { GraffitiMessage, Wall } from './model';

export async function handleMessageCreated(
  ctx: any,
  event: any,
  store: Store
) {
  const {
    author,
    messageId,
    tool,
    size,
    color,
    content,
    position,
    timestamp,
    expiryTime
  } = event.data;

  const message = new GraffitiMessage({
    id: messageId.toString(),
    author: author.toString(),
    tool: tool.toString(),
    size: size.toNumber(),
    color: color.toString(),
    content: content.toString(),
    x: position[0].toNumber(),
    y: position[1].toNumber(),
    timestamp: timestamp.toBigInt(),
    expiryTime: expiryTime.toBigInt(),
    isExpired: false,
    blockNumber: ctx.block.height,
    transactionHash: event.transactionHash
  });

  await store.save(message);

  console.log(`Indexed graffiti message ${messageId} from ${author}`);
}

export async function handleMessageExpired(
  ctx: any,
  event: any,
  store: Store
) {
  const { messageId } = event.data;

  const message = await store.get(GraffitiMessage, messageId.toString());

  if (message) {
    message.isExpired = true;
    await store.save(message);
    console.log(`Marked message ${messageId} as expired`);
  }
}

export async function handleWallMinted(
  ctx: any,
  event: any,
  store: Store
) {
  const {
    wallId,
    owner,
    tokenId,
    metadata,
    timestamp
  } = event.data;

  const wall = new Wall({
    id: wallId.toString(),
    owner: owner.toString(),
    tokenId: tokenId.toString(),
    metadata: metadata.toString(),
    mintedAt: timestamp.toBigInt()
  });

  await store.save(wall);

  console.log(`Indexed wall NFT ${wallId} minted by ${owner}`);
}

export async function cleanupExpiredMessages(store: Store) {
  const now = BigInt(Date.now());
  const expiredMessages = await store.find(GraffitiMessage, {
    where: {
      expiryTime: { $lt: now },
      isExpired: false
    }
  });

  for (const message of expiredMessages) {
    message.isExpired = true;
    await store.save(message);
  }

  if (expiredMessages.length > 0) {
    console.log(`Cleaned up ${expiredMessages.length} expired messages`);
  }
}