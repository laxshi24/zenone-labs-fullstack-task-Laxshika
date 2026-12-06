using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

public class AdminControllerTests
{
    private static AdminController Create(AppDbContext db)
    {
        return new AdminController(db, new NotificationService(db));
    }

    [Fact]
    public async Task ReviewTask_ApprovePendingTask_NotifiesOwner()
    {
        await using var db = TestHelper.NewDb();
        var owner = TestHelper.AddUser(db, "Owner");
        var admin = TestHelper.AddUser(db, "Admin", "Admin");
        var task = TestHelper.AddTask(db, owner);
        var controller = Create(db);
        TestHelper.Login(controller, admin);

        var result = await controller.ReviewTask(task.Id,
            new TaskReviewRequest { ReviewStatus = TaskReviewStatus.Approved },
            CancellationToken.None);

        Assert.IsType<OkObjectResult>(result.Result);
        Assert.Equal(TaskReviewStatus.Approved, task.ReviewStatus);
        var notification = Assert.Single(await db.Notifications.ToListAsync());
        Assert.Equal(owner.Id, notification.RecipientId);
    }

    [Fact]
    public async Task ReviewTask_RejectWithoutReason_ReturnsBadRequest()
    {
        await using var db = TestHelper.NewDb();
        var owner = TestHelper.AddUser(db, "Owner");
        var admin = TestHelper.AddUser(db, "Admin", "Admin");
        var task = TestHelper.AddTask(db, owner);
        var controller = Create(db);
        TestHelper.Login(controller, admin);

        var result = await controller.ReviewTask(task.Id,
            new TaskReviewRequest
            {
                ReviewStatus = TaskReviewStatus.Rejected,
                ReviewNote = " "
            }, CancellationToken.None);

        Assert.IsType<BadRequestObjectResult>(result.Result);
        Assert.Equal(TaskReviewStatus.Pending, task.ReviewStatus);
        Assert.Empty(await db.Notifications.ToListAsync());
    }

    [Fact]
    public async Task ReviewTask_RejectWithReason_StoresReasonAndNotifiesOwner()
    {
        await using var db = TestHelper.NewDb();
        var owner = TestHelper.AddUser(db, "Owner");
        var admin = TestHelper.AddUser(db, "Admin", "Admin");
        var task = TestHelper.AddTask(db, owner);
        var controller = Create(db);
        TestHelper.Login(controller, admin);

        var result = await controller.ReviewTask(task.Id,
            new TaskReviewRequest
            {
                ReviewStatus = TaskReviewStatus.Rejected,
                ReviewNote = " Add delivery date. "
            }, CancellationToken.None);

        Assert.IsType<OkObjectResult>(result.Result);
        Assert.Equal(TaskReviewStatus.Rejected, task.ReviewStatus);
        Assert.Equal("Add delivery date.", task.ReviewNote);
        var notification = Assert.Single(await db.Notifications.ToListAsync());
        Assert.Equal(owner.Id, notification.RecipientId);
    }

    [Fact]
    public async Task ReviewTask_AlreadyApprovedTask_ReturnsConflict()
    {
        await using var db = TestHelper.NewDb();
        var owner = TestHelper.AddUser(db, "Owner");
        var admin = TestHelper.AddUser(db, "Admin", "Admin");
        var task = TestHelper.AddTask(db, owner, reviewStatus: TaskReviewStatus.Approved);
        var controller = Create(db);
        TestHelper.Login(controller, admin);

        var result = await controller.ReviewTask(task.Id,
            new TaskReviewRequest
            {
                ReviewStatus = TaskReviewStatus.Rejected,
                ReviewNote = "Reason"
            }, CancellationToken.None);

        Assert.IsType<ConflictObjectResult>(result.Result);
    }

    [Fact]
    public async Task UpdateTask_AdminEdit_UpdatesAndNotifiesOwner()
    {
        await using var db = TestHelper.NewDb();
        var owner = TestHelper.AddUser(db, "Owner");
        var admin = TestHelper.AddUser(db, "Admin", "Admin");
        var task = TestHelper.AddTask(db, owner, title: "Original");
        var controller = Create(db);
        TestHelper.Login(controller, admin);

        var result = await controller.UpdateTask(task.Id, new TaskRequest
        {
            Title = "Edited",
            Status = TaskItemStatus.ToDo
        }, CancellationToken.None);

        Assert.IsType<OkObjectResult>(result.Result);
        Assert.Equal("Edited", task.Title);
        var notification = Assert.Single(await db.Notifications.ToListAsync());
        Assert.Equal(owner.Id, notification.RecipientId);
    }

    [Fact]
    public void AdminController_RequiresAdminRole()
    {
        var attribute = Assert.Single(
            typeof(AdminController).GetCustomAttributes(typeof(AuthorizeAttribute), true)
                .Cast<AuthorizeAttribute>());

        Assert.Equal("Admin", attribute.Roles);
    }
}
