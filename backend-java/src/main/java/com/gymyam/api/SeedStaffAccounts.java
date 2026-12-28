package com.gymyam.api;

import com.gymyam.service.AuthService;

public class SeedStaffAccounts {
    public static void main(String[] args) throws Exception {
        AuthService authService = new AuthService();

        // 1. Admin
        var admin = authService.registerAdmin(
            "admin",
            "admin@gmail.com",
            "admin123",
            "085293481656"
        );
        System.out.println("ADMIN OK: " + admin);

        // 2. Coach 1: Rakaa Ahuy
        var coach1 = authService.registerCoach(
            "rakaa ahuy",
            "rakaa@gmail.com",
            "rakaa123",
            "087834268912",
            "muay thai",
            null,
            true
        );
        System.out.println("COACH 1 OK: " + coach1);

        // 3. Coach 2: Yusuf Rahardian
        var coach2 = authService.registerCoach(
            "yusuf rahardian",
            "yusufrahardian@gmail.com",
            "yusuf123",
            "087833557801",
            "Strength & Powerlifting",
            null,
            true
        );
        System.out.println("COACH 2 OK: " + coach2);

        // 4. Coach 3: Carmen Ping
        var coach3 = authService.registerCoach(
            "carmen ping",
            "carmenping@gmail.com",
            "carmen123",
            "085278220907",
            "Pilates",
            null,
            true
        );
        System.out.println("COACH 3 OK: " + coach3);
    }
}