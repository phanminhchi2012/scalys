package com.example.scalys.controllers;

import jakarta.servlet.http.HttpServletRequest;

/**
 * Behind Cloudflare Pages every request reaches the API from a proxy address, so the Pages function passes
 * the visitor's address in a header. A direct caller can forge it: use it for submission limits, not for login.
 */
final class VisitorAddress {
    private static final String HEADER = "X-Visitor-IP";

    private VisitorAddress() {
    }

    static String of(HttpServletRequest request) {
        String address = request.getHeader(HEADER);
        return address != null && address.matches("[0-9a-fA-F:.]{3,45}") ? address : request.getRemoteAddr();
    }
}
