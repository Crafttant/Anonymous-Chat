import { createClient } from 'redis';

let redisClient = null;
let isRedisConnected = false;

// Local cache fallback
const localCache = new Map();

export async function connectRedis() {
  if (process.env.REDIS_URL) {
    try {
      const isTLS = process.env.REDIS_URL.startsWith('rediss://');
      redisClient = createClient({
        url: process.env.REDIS_URL,
        socket: {
          tls: isTLS,
          rejectUnauthorized: false,
          reconnectStrategy: (retries) => {
            if (retries > 5) {
              console.error('Redis max reconnection attempts reached. Switching to in-memory cache.');
              isRedisConnected = false;
              return false; // stop reconnecting
            }
            return Math.min(retries * 500, 3000); // exponential backoff
          }
        }
      });
      redisClient.on('error', (err) => {
        console.error('Redis Client Error:', err.message);
        isRedisConnected = false;
      });
      await redisClient.connect();
      isRedisConnected = true;
      console.log('Redis connected successfully.');
    } catch (error) {
      console.error('Redis connection failed, falling back to local memory cache:', error.message);
      isRedisConnected = false;
    }
  } else {
    console.log('REDIS_URL not provided. Running in-memory cache mode.');
    isRedisConnected = false;
  }
}

export const cacheService = {
  set: async (key, value, expirySeconds = null) => {
    if (isRedisConnected && redisClient) {
      if (expirySeconds) {
        return await redisClient.set(key, JSON.stringify(value), { EX: expirySeconds });
      }
      return await redisClient.set(key, JSON.stringify(value));
    } else {
      localCache.set(key, value);
      if (expirySeconds) {
        setTimeout(() => {
          localCache.delete(key);
        }, expirySeconds * 1000);
      }
      return 'OK';
    }
  },

  get: async (key) => {
    if (isRedisConnected && redisClient) {
      const data = await redisClient.get(key);
      return data ? JSON.parse(data) : null;
    } else {
      return localCache.get(key) || null;
    }
  },

  del: async (key) => {
    if (isRedisConnected && redisClient) {
      return await redisClient.del(key);
    } else {
      return localCache.delete(key);
    }
  }
};
