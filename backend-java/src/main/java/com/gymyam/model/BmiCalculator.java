// src/main/java/com/gymyam/model/BmiCalculator.java
package com.gymyam.model;

public final class BmiCalculator {
    private BmiCalculator() {}

    public static double hitungNilai(double beratKg, double tinggiCm) {
        if (tinggiCm <= 0 || beratKg <= 0) {
            throw new IllegalArgumentException("Berat dan tinggi harus lebih dari 0.");
        }
        double tinggiMeter = tinggiCm / 100.0;
        double bmi = beratKg / (tinggiMeter * tinggiMeter);
        return Math.round(bmi * 100.0) / 100.0;
    }

    public static String tentukanKategori(double bmi) {
        if (bmi < 18.5) return "Underweight";
        if (bmi < 25.0) return "Normal";
        if (bmi < 30.0) return "Overweight";
        return "Obese";
    }
}