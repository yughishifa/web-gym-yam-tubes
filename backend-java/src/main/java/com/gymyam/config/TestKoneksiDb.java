package com.gymyam.config;

import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

public class TestKoneksiDb {

    public static void main(String[] args) {
        try (Connection conn = DatabaseConfig.getConnection();
             Statement stmt = conn.createStatement()) {

            DatabaseMetaData meta = conn.getMetaData();
            System.out.println("Koneksi BERHASIL!");
            System.out.println("Database : " + conn.getCatalog());
            System.out.println("Driver   : " + meta.getDriverName() + " " + meta.getDriverVersion());

            try (ResultSet rs = stmt.executeQuery("SELECT COUNT(*) AS total_tabel FROM information_schema.tables WHERE table_schema = DATABASE()")) {
                if (rs.next()) {
                    System.out.println("Jumlah tabel terdeteksi: " + rs.getInt("total_tabel"));
                }
            }
        } catch (SQLException e) {
            System.err.println("Koneksi GAGAL: " + e.getMessage());
            e.printStackTrace();
        }
    }
}