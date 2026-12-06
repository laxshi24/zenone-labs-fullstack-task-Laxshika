using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

public class AuthControllerTests
{
    [Fact]
    public async Task Register_NewEmail_NormalizesEmailHashesPasswordAndCreatesUser()
    {
        await using var db = TestHelper.NewDb();
        var controller = new AuthController(db, new TokenService(TestHelper.Config()));

        var result = await controller.Register(new RegisterRequest
        {
            Name = " Alex ",
            Email = " ALEX@EXAMPLE.COM ",
            Password = "StrongPass123!"
        });

        Assert.IsType<ObjectResult>(result.Result);
        var stored = await db.Users.SingleAsync();
        Assert.Equal("Alex", stored.Name);
        Assert.Equal("alex@example.com", stored.Email);
        Assert.Equal("User", stored.Role);
        Assert.True(BCrypt.Net.BCrypt.Verify("StrongPass123!", stored.PasswordHash));
    }

    [Fact]
    public async Task Register_DuplicateEmailDifferentCase_ReturnsConflict()
    {
        await using var db = TestHelper.NewDb();
        TestHelper.AddUser(db, "Existing", email: "alex@example.com");
        var controller = new AuthController(db, new TokenService(TestHelper.Config()));

        var result = await controller.Register(new RegisterRequest
        {
            Name = "Another",
            Email = "ALEX@EXAMPLE.COM",
            Password = "StrongPass123!"
        });

        Assert.IsType<ConflictObjectResult>(result.Result);
        Assert.Equal(1, await db.Users.CountAsync());
    }

    [Fact]
    public async Task Login_WrongPassword_ReturnsUnauthorized()
    {
        await using var db = TestHelper.NewDb();
        TestHelper.AddUser(db, "Alex", email: "alex@example.com");
        var controller = new AuthController(db, new TokenService(TestHelper.Config()));

        var result = await controller.Login(new LoginRequest
        {
            Email = "alex@example.com",
            Password = "WrongPassword"
        });

        Assert.IsType<UnauthorizedObjectResult>(result.Result);
    }

    [Fact]
    public async Task Login_ValidCredentials_ReturnsTokenAndUser()
    {
        await using var db = TestHelper.NewDb();
        TestHelper.AddUser(db, "Alex", email: "alex@example.com");
        var controller = new AuthController(db, new TokenService(TestHelper.Config()));

        var result = await controller.Login(new LoginRequest
        {
            Email = "ALEX@EXAMPLE.COM",
            Password = "UnitTest123!"
        });

        var response = Assert.IsType<OkObjectResult>(result.Result);
        var auth = Assert.IsType<AuthResponse>(response.Value);
        Assert.False(string.IsNullOrWhiteSpace(auth.Token));
        Assert.Equal("alex@example.com", auth.User.Email);
        Assert.Equal("User", auth.User.Role);
    }
}
