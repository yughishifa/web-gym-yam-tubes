package com.gymyam.api;

import java.sql.SQLException;

public final class ErrorMapper {
    private ErrorMapper() {}

    public static ApiResponse<Void> fromException(Exception ex) {
        if (ex instanceof IllegalArgumentException) {
            return ApiResponse.fail(400, ex.getMessage());
        }
        if (ex instanceof IllegalStateException) {
            return ApiResponse.fail(409, ex.getMessage());
        }
        if (ex instanceof SQLException) {
            return ApiResponse.fail(500, "Kesalahan basis data.");
        }
        return ApiResponse.fail(500, "Terjadi kesalahan internal.");
    }
}