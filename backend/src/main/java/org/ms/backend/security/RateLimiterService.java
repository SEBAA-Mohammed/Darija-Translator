package org.ms.backend.security;

import org.ms.backend.config.AppProperties;
import org.ms.backend.exception.RateLimitExceededException;
import org.springframework.stereotype.Service;

import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedQueue;

@Service
public class RateLimiterService {

    private final AppProperties appProperties;
    private final ConcurrentHashMap<String, ConcurrentLinkedQueue<Long>> requestTimestamps = new ConcurrentHashMap<>();

    public RateLimiterService(AppProperties appProperties) {
        this.appProperties = appProperties;
    }

    public void checkRateLimit(String key) {
        int maxPerMinute = appProperties.rateLimit().perMinute();
        if (maxPerMinute <= 0) {
            return;
        }

        long now = System.currentTimeMillis();
        long windowStart = now - 60_000L;

        ConcurrentLinkedQueue<Long> queue = requestTimestamps.computeIfAbsent(key, k -> new ConcurrentLinkedQueue<>());

        while (!queue.isEmpty() && queue.peek() < windowStart) {
            queue.poll();
        }

        if (queue.size() >= maxPerMinute) {
            throw new RateLimitExceededException("Rate limit exceeded. Maximum " + maxPerMinute + " requests per minute allowed.");
        }

        queue.add(now);
    }

    public void reset() {
        requestTimestamps.clear();
    }
}
