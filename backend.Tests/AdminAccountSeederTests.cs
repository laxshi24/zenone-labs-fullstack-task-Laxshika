using Microsoft.EntityFrameworkCore;

public class AdminAccountSeederTests
{
    [Fact]
    public async Task SeedAsync_NoSettings_DoesNotCreateAccount()
    {
        await using var db = TestHelper.NewDb();
        var seeder = new AdminAccountSeeder(db, TestHelper.Config());

        await seeder.SeedAsync();

        Assert.Empty(await db.Users.ToListAsync());
    }

    [Fact]
    public async Task SeedAsync_OnlyEmailConfigured_ThrowsConfigurationError()
    {
        await using var db = TestHelper.NewDb();
        var configuration = TestHelper.Config(new Dictionary<string, string?>
        {
            ["Admin:Email"] = "admin@example.com"
        });
        var seeder = new AdminAccountSeeder(db, configuration);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => seeder.SeedAsync());
    }

    [Fact]
    public async Task SeedAsync_ValidSettings_CreatesHashedAdmin()
    {
        await using var db = TestHelper.NewDb();
        var password = "StrongAdminPass123!";
        var configuration = TestHelper.Config(new Dictionary<string, string?>
        {
            ["Admin:Email"] = "admin@example.com",
            ["Admin:Password"] = password
        });
        var seeder = new AdminAccountSeeder(db, configuration);

        await seeder.SeedAsync();

        var admin = await db.Users.SingleAsync();
        Assert.Equal("Admin", admin.Role);
        Assert.True(BCrypt.Net.BCrypt.Verify(password, admin.PasswordHash));
    }
}
