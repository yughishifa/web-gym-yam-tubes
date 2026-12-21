// src/main/java/com/gymyam/interfaces/Autentikasi.java
package com.gymyam.interfaces;

public interface Autentikasi {
    boolean login(String email, String password);
    void logout();
}