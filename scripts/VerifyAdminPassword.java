import java.io.Console;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import org.springframework.security.crypto.bcrypt.BCrypt;

class VerifyAdminPassword {
    public static void main(String[] args) throws Exception {
        Console console = System.console();
        if (console == null) {
            System.err.println("Run this command in an interactive CMD window.");
            System.exit(2);
        }

        String hash;
        if (args.length == 2 && "--local".equals(args[0])) {
            hash = Files.readAllLines(Path.of(args[1]), StandardCharsets.UTF_8).stream()
                    .filter(line -> line.startsWith("ADMIN_PASSWORD_HASH="))
                    .map(line -> line.substring("ADMIN_PASSWORD_HASH=".length()).trim())
                    .findFirst().orElseThrow(() -> new IllegalArgumentException("Local admin hash is missing."));
        } else {
            char[] hashInput = console.readPassword("Paste Render ADMIN_PASSWORD_HASH: ");
            if (hashInput == null) return;
            hash = new String(hashInput).trim();
            Arrays.fill(hashInput, '\0');
        }
        if (!hash.matches("^\\$2[aby]\\$\\d{2}\\$[./A-Za-z0-9]{53}$")) {
            System.out.println("HASH_INVALID: paste only the BCrypt value after the equals sign.");
            return;
        }

        char[] password = console.readPassword("Enter the password to check: ");
        if (password == null) return;
        boolean matches = BCrypt.checkpw(new String(password), hash);
        Arrays.fill(password, '\0');
        System.out.println(matches ? "MATCH: the password matches this hash."
                : "NO_MATCH: the password does not match this hash.");
    }
}
