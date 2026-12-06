using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;

public static class TestHelper
{
    public static AppDbContext NewDb()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .ConfigureWarnings(warnings =>
                warnings.Ignore(InMemoryEventId.TransactionIgnoredWarning))
            .Options;

        return new AppDbContext(options);
    }

    public static User AddUser(AppDbContext db, string name, string role = "User", string? email = null)
    {
        var user = new User
        {
            Name = name,
            Role = role,
            Email = email ?? $"{Guid.NewGuid():N}@example.com",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("UnitTest123!")
        };
        db.Users.Add(user);
        db.SaveChanges();
        return user;
    }

    public static TaskItem AddTask(
        AppDbContext db,
        User owner,
        TaskItemStatus status = TaskItemStatus.ToDo,
        TaskReviewStatus reviewStatus = TaskReviewStatus.Pending,
        string title = "Test task")
    {
        var task = new TaskItem
        {
            Title = title,
            Status = status,
            ReviewStatus = reviewStatus,
            UserId = owner.Id,
            User = owner
        };
        db.Tasks.Add(task);
        db.SaveChanges();
        return task;
    }

    public static void Login(ControllerBase controller, User user)
    {
        var identity = new ClaimsIdentity(
            new[]
            {
                new Claim("sub", user.Id.ToString()),
                new Claim("name", user.Name),
                new Claim("role", user.Role)
            },
            "UnitTest",
            "name",
            "role");

        controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext
            {
                User = new ClaimsPrincipal(identity)
            }
        };
    }

    public static IConfiguration Config(Dictionary<string, string?>? overrides = null)
    {
        var settings = new Dictionary<string, string?>
        {
            ["Jwt:Key"] = "unit-test-signing-key-with-more-than-32-characters",
            ["Jwt:Issuer"] = "unit-test-issuer",
            ["Jwt:Audience"] = "unit-test-audience",
            ["Jwt:ExpiryMinutes"] = "30"
        };

        if (overrides is not null)
        {
            foreach (var item in overrides)
                settings[item.Key] = item.Value;
        }

        return new ConfigurationBuilder().AddInMemoryCollection(settings).Build();
    }

    public static T Value<T>(ActionResult<T> result)
    {
        return (T)((Microsoft.AspNetCore.Mvc.ObjectResult)result.Result!).Value!;
    }
}
