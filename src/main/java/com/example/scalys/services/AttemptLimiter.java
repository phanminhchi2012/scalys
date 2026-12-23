package com.example.scalys.services;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

/** Counts recent attempts per key in memory and blocks a key that reaches the maximum within the window. */
public class AttemptLimiter {
    private final int maxAttempts;
    private final Duration window;
    private final Map<String, Deque<Instant>> attempts = new HashMap<>();

    public AttemptLimiter(int maxAttempts, Duration window) {
        this.maxAttempts = maxAttempts;
        this.window = window;
    }

    public synchronized boolean isBlocked(String key) {
        removeExpired();
        Deque<Instant> times = attempts.get(key);
        return times != null && times.size() >= maxAttempts;
    }

    public synchronized void record(String key) {
        attempts.computeIfAbsent(key, ignored -> new ArrayDeque<>()).addLast(Instant.now());
    }

    public synchronized void clear(String key) {
        attempts.remove(key);
    }

    private void removeExpired() {
        Instant cutoff = Instant.now().minus(window);
        attempts.values().forEach(times -> times.removeIf(time -> time.isBefore(cutoff)));
        attempts.values().removeIf(Deque::isEmpty);
    }
}
