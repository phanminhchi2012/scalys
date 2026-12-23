package com.example.scalys.controllers;

import com.example.scalys.dtos.CustomerAccountRequests;
import com.example.scalys.dtos.UnifiedLoginRequest;
import com.example.scalys.dtos.UnifiedLoginResponse;
import com.example.scalys.services.CustomerAccountService;
import com.example.scalys.services.CustomerSessionService;
import com.example.scalys.services.AdminUserService;
import com.example.scalys.services.AttemptLimiter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class UnifiedLoginController {
    private static final String BAD_LOGIN = "Tài khoản hoặc mật khẩu không đúng.";
    private static final String LOCKED = "Đăng nhập sai 5 lần. Vui lòng thử lại sau 5 phút.";
    private final String adminUsername;
    private final UserDetailsService adminUsers;
    private final PasswordEncoder encoder;
    private final AttemptLimiter failedAdminLogins = new AttemptLimiter(5, Duration.ofMinutes(5));
    private final CustomerAccountService accounts;
    private final CustomerSessionService sessions;
    private final AdminUserService staff;
    private final HttpSessionSecurityContextRepository securityContexts = new HttpSessionSecurityContextRepository();

    public UnifiedLoginController(@Value("${ADMIN_USERNAME:}") String adminUsername,
                                  UserDetailsService adminUsers, PasswordEncoder encoder,
                                  CustomerAccountService accounts,
                                  CustomerSessionService sessions, AdminUserService staff) {
        this.adminUsername = adminUsername;
        this.adminUsers = adminUsers;
        this.encoder = encoder;
        this.accounts = accounts;
        this.sessions = sessions;
        this.staff = staff;
    }

    @PostMapping("/api/auth/login")
    public UnifiedLoginResponse login(@Valid @RequestBody UnifiedLoginRequest input,
                                      HttpServletRequest request, HttpServletResponse response) {
        String identifier = input.identifier().trim();
        if (!adminUsername.isBlank() && adminUsername.equals(identifier)) {
            if (failedAdminLogins.isBlocked(identifier))
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, LOCKED);
            var admin = adminUsers.loadUserByUsername(identifier);
            if (!encoder.matches(input.password(), admin.getPassword())) {
                failedAdminLogins.record(identifier);
                boolean locked = failedAdminLogins.isBlocked(identifier);
                throw new ResponseStatusException(locked ? HttpStatus.TOO_MANY_REQUESTS : HttpStatus.UNAUTHORIZED,
                        locked ? LOCKED : BAD_LOGIN);
            }
            failedAdminLogins.clear(identifier);
            startAdminSession(admin, request, response);
            return new UnifiedLoginResponse("ADMIN");
        }
        if (!identifier.contains("@")) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, BAD_LOGIN);
        if (staff.isStaffEmail(identifier)) {
            var principal = staff.loginStaff(identifier, input.password(), request.getRemoteAddr());
            startAdminSession(principal, request, response);
            return new UnifiedLoginResponse("STAFF");
        }
        var account = accounts.login(new CustomerAccountRequests.Login(identifier, input.password()),
                request.getRemoteAddr());
        sessions.start(request, account);
        return new UnifiedLoginResponse("CUSTOMER");
    }

    private void startAdminSession(UserDetails user, HttpServletRequest request, HttpServletResponse response) {
        request.getSession(true);
        request.changeSessionId();
        sessions.logout(request);
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(user, null, user.getAuthorities()));
        SecurityContextHolder.setContext(context);
        securityContexts.saveContext(context, request, response);
    }
}
