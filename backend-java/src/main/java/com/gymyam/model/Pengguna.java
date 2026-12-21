// src/main/java/com/gymyam/model/Pengguna.java
package com.gymyam.model;

import com.gymyam.enums.Role;
import com.gymyam.interfaces.Autentikasi;

public abstract class Pengguna implements Autentikasi {
    protected int idPengguna;
    protected String nama;
    protected String email;
    protected String passwordHash;
    protected String noHp;
    protected Role role;
    protected boolean loggedIn;

    public Pengguna(int idPengguna, String nama, String email, String passwordHash, String noHp, Role role) {
        this.idPengguna = idPengguna;
        this.nama = nama;
        this.email = email;
        this.passwordHash = passwordHash;
        this.noHp = noHp;
        this.role = role;
    }

    @Override
    public boolean login(String email, String password) {
        if (this.email != null && this.email.equalsIgnoreCase(email)
                && this.passwordHash != null && this.passwordHash.equals(password)) {
            this.loggedIn = true;
            return true;
        }
        return false;
    }

    @Override
    public void logout() {
        this.loggedIn = false;
    }

    public abstract String getInfoDashboard();

    public int getIdPengguna() { return idPengguna; }
    public String getNama() { return nama; }
    public String getEmail() { return email; }
    public String getNoHp() { return noHp; }
    public Role getRole() { return role; }
    public boolean isLoggedIn() { return loggedIn; }
    public void setNama(String nama) { this.nama = nama; }
    public void setNoHp(String noHp) { this.noHp = noHp; }
}