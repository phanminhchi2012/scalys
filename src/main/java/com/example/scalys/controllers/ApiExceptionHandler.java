package com.example.scalys.controllers;

import com.example.scalys.dtos.ApiError;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** Every API error is returned as {"message": "..."} so the frontend can show it to the user. */
@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> unexpected(Exception error) {
        logger.error("Unexpected API error", error);
        return ResponseEntity.internalServerError().body(new ApiError("Máy chủ gặp lỗi. Vui lòng thử lại sau."));
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(Exception error, Object body, HttpHeaders headers,
                                                             HttpStatusCode status, WebRequest request) {
        return super.handleExceptionInternal(error, new ApiError(message(error, status)), headers, status, request);
    }

    private static String message(Exception error, HttpStatusCode status) {
        if (error instanceof ResponseStatusException failure && failure.getReason() != null)
            return failure.getReason();
        if (error instanceof MethodArgumentNotValidException invalid)
            return invalid.getBindingResult().getAllErrors().getFirst().getDefaultMessage();
        if (error instanceof MaxUploadSizeExceededException)
            return "Tệp vượt quá 90 MB. Vui lòng chọn tệp nhỏ hơn.";
        return switch (status.value()) {
            case 404 -> "Không tìm thấy nội dung yêu cầu.";
            case 405 -> "Thao tác không được hỗ trợ.";
            default -> status.is4xxClientError() ? "Dữ liệu gửi lên không hợp lệ."
                    : "Máy chủ gặp lỗi. Vui lòng thử lại sau.";
        };
    }
}
