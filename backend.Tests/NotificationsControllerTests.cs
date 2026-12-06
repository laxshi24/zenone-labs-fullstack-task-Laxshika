using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

public class NotificationsControllerTests
{
    [Fact]
    public async Task GetAll_UserSeesOnlyOwnNotificationsAndUnreadCount()
    {
        await using var db = TestHelper.NewDb();
        var user = TestHelper.AddUser(db, "User");
        var other = TestHelper.AddUser(db, "Other");
        db.Notifications.AddRange(
            new NotificationItem { RecipientId = user.Id, Title = "Unread", Message = "One" },
            new NotificationItem { RecipientId = user.Id, Title = "Read", Message = "Two", IsRead = true },
            new NotificationItem { RecipientId = other.Id, Title = "Private", Message = "Three" });
        await db.SaveChangesAsync();

        var controller = new NotificationsController(db);
        TestHelper.Login(controller, user);

        var result = await controller.GetAll(CancellationToken.None);

        var response = TestHelper.Value(result);
        Assert.Equal(2, response.Items.Count);
        Assert.Equal(1, response.UnreadCount);
        Assert.DoesNotContain(response.Items, item => item.Title == "Private");
    }

    [Fact]
    public async Task MarkRead_OwnNotification_MarksItRead()
    {
        await using var db = TestHelper.NewDb();
        var user = TestHelper.AddUser(db, "User");
        var notification = new NotificationItem
        {
            RecipientId = user.Id,
            Title = "Status",
            Message = "Changed"
        };
        db.Notifications.Add(notification);
        await db.SaveChangesAsync();
        var controller = new NotificationsController(db);
        TestHelper.Login(controller, user);

        var result = await controller.MarkRead(notification.Id, CancellationToken.None);

        Assert.IsType<NoContentResult>(result);
        Assert.True(notification.IsRead);
    }

    [Fact]
    public async Task MarkRead_OtherUsersNotification_ReturnsNotFound()
    {
        await using var db = TestHelper.NewDb();
        var owner = TestHelper.AddUser(db, "Owner");
        var other = TestHelper.AddUser(db, "Other");
        var notification = new NotificationItem
        {
            RecipientId = owner.Id,
            Title = "Private",
            Message = "Private"
        };
        db.Notifications.Add(notification);
        await db.SaveChangesAsync();
        var controller = new NotificationsController(db);
        TestHelper.Login(controller, other);

        var result = await controller.MarkRead(notification.Id, CancellationToken.None);

        Assert.IsType<NotFoundObjectResult>(result);
        Assert.False(notification.IsRead);
    }
}
