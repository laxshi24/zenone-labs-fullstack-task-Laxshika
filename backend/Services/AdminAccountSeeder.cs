using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

public sealed class AdminAccountSeeder(AppDbContext db, IConfiguration configuration)
{
    public async Task SeedAsync(CancellationToken cancellationToken = default)
    {
        var configuredEmail = configuration["Admin:Email"];
        var password = configuration["Admin:Password"];

        if (string.IsNullOrWhiteSpace(configuredEmail) && string.IsNullOrWhiteSpace(password))
            return;

        if (string.IsNullOrWhiteSpace(configuredEmail) ||
            string.IsNullOrWhiteSpace(password) ||
            !new EmailAddressAttribute().IsValid(configuredEmail))
            throw new InvalidOperationException("Configure a valid Admin:Email and Admin:Password together.");

        var email = configuredEmail.Trim().ToLowerInvariant();
        var admin = await db.Users.FirstOrDefaultAsync(user => user.Email == email, cancellationToken);

        if (admin is null)
        {
            admin = new User
            {
                Name = "Administrator",
                Email = email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(password),
                Role = "Admin"
            };
            db.Users.Add(admin);
        }
        else
        {
            admin.Role = "Admin";
            if (!BCrypt.Net.BCrypt.Verify(password, admin.PasswordHash))
                admin.PasswordHash = BCrypt.Net.BCrypt.HashPassword(password);
        }

        await db.SaveChangesAsync(cancellationToken);
    }
}
