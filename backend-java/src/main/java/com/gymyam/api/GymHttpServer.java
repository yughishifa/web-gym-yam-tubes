package com.gymyam.api;

import com.gymyam.service.AuthService;
import com.gymyam.service.BimbinganService;
import com.gymyam.service.BmiService;
import com.gymyam.service.MembershipService;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import java.util.Map;

public class GymHttpServer {

    private final AuthService authService = new AuthService();
    private final MembershipService membershipService = new MembershipService();
    private final BmiService bmiService = new BmiService();
    private final BimbinganService bimbinganService = new BimbinganService();

    public void start(int port) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);

        server.createContext("/health", exchange ->
            writeJson(exchange, ApiResponse.ok("OK", Map.of("service", "gym-yam-backend")))
        );

        server.createContext("/api/packages", exchange -> {
            if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
                writeJson(exchange, ApiResponse.fail(405, "Method not allowed"));
                return;
            }
            try {
                var packages = membershipService.getDaftarPaket();
                writeJson(exchange, ApiResponse.ok("Daftar paket berhasil diambil", packages));
            } catch (Exception ex) {
              writeJson(exchange, ErrorMapper.fromException(ex));
            }
        });

        server.createContext("/api/coaches", exchange -> {
            if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
                writeJson(exchange, ApiResponse.fail(405, "Method not allowed"));
                return;
            }
            try {
                var coaches = bimbinganService.getDaftarCoach();
                writeJson(exchange, ApiResponse.ok("Daftar coach berhasil diambil", coaches));
            } catch (Exception ex) {
              writeJson(exchange, ErrorMapper.fromException(ex));
            }
        });

        server.setExecutor(null);
        server.start();
        System.out.println("[OK] GymHttpServer berjalan di http://localhost:" + port);
    }

    private void writeJson(HttpExchange exchange, ApiResponse<?> payload) throws IOException {
        String body = """
            {"success":%s,"status":%d,"message":%s}
            """.formatted(
                payload.success(),
                payload.status(),
                jsonQuote(payload.message())
            ).trim();

        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        exchange.sendResponseHeaders(payload.status(), bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private String jsonQuote(String text) {
        if (text == null) return "null";
        String escaped = text
            .replace("\\", "\\\\")
            .replace("\"", "\\\"")
            .replace("\n", "\\n")
            .replace("\r", "\\r");
        return "\"" + escaped + "\"";
    }

    public static void main(String[] args) throws Exception {
        new GymHttpServer().start(8080);
    }
}