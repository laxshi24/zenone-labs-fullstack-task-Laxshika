using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

public class TasksControllerTests
{
    private static TasksController Create(AppDbContext db)
    {
        return new TasksController(db, new NotificationService(db));
    }

    [Fact]
    public async Task Create_NewTask_SetsPendingAndNotifiesAdmin()
    {
        await using var db = TestHelper.NewDb();
        var owner = TestHelper.AddUser(db, "Owner");
        var admin = TestHelper.AddUser(db, "Admin", "Admin");
        var controller = Create(db);
        TestHelper.Login(controller, owner);

        var result = await controller.Create(new TaskRequest
        {
            Title = "Release plan",
            Status = TaskItemStatus.Completed
        }, CancellationToken.None);

        Assert.IsType<CreatedAtActionResult>(result.Result);
        var task = await db.Tasks.SingleAsync();
        Assert.Equal(TaskReviewStatus.Pending, task.ReviewStatus);
        Assert.Equal(TaskItemStatus.ToDo, task.Status);

        var notification = await db.Notifications.SingleAsync();
        Assert.Equal(admin.Id, notification.RecipientId);
        Assert.Equal(task.Id, notification.TaskId);
    }

    [Fact]
    public async Task GetAll_UserSeesOnlyOwnTasks()
    {
        await using var db = TestHelper.NewDb();
        var owner = TestHelper.AddUser(db, "Owner");
        var other = TestHelper.AddUser(db, "Other");
        TestHelper.AddTask(db, owner, title: "Owner task");
        TestHelper.AddTask(db, other, title: "Other task");
        var controller = Create(db);
        TestHelper.Login(controller, owner);

        var result = await controller.GetAll(null, null, 1, 10, CancellationToken.None);

        var page = TestHelper.Value(result);
        Assert.Equal(1, page.TotalCount);
        Assert.Equal("Owner task", Assert.Single(page.Items).Title);
    }

    [Fact]
    public async Task GetAll_AdminSeesAllTasks()
    {
        await using var db = TestHelper.NewDb();
        var owner = TestHelper.AddUser(db, "Owner");
        var other = TestHelper.AddUser(db, "Other");
        var admin = TestHelper.AddUser(db, "Admin", "Admin");
        TestHelper.AddTask(db, owner);
        TestHelper.AddTask(db, other);
        var controller = Create(db);
        TestHelper.Login(controller, admin);

        var result = await controller.GetAll(null, null, 1, 10, CancellationToken.None);

        Assert.Equal(2, TestHelper.Value(result).TotalCount);
    }

    [Fact]
    public async Task GetById_OtherUsersTask_ReturnsNotFound()
    {
        await using var db = TestHelper.NewDb();
        var owner = TestHelper.AddUser(db, "Owner");
        var other = TestHelper.AddUser(db, "Other");
        var task = TestHelper.AddTask(db, owner);
        var controller = Create(db);
        TestHelper.Login(controller, other);

        var result = await controller.GetById(task.Id, CancellationToken.None);

        Assert.IsType<NotFoundObjectResult>(result.Result);
    }

    [Fact]
    public async Task Update_PendingTask_ProgressChangeIsIgnored()
    {
        await using var db = TestHelper.NewDb();
        var owner = TestHelper.AddUser(db, "Owner");
        var task = TestHelper.AddTask(db, owner);
        var controller = Create(db);
        TestHelper.Login(controller, owner);

        var result = await controller.Update(task.Id, new TaskRequest
        {
            Title = task.Title,
            Status = TaskItemStatus.Completed
        }, CancellationToken.None);

        Assert.IsType<OkObjectResult>(result.Result);
        Assert.Equal(TaskItemStatus.ToDo, task.Status);
        Assert.Equal(TaskReviewStatus.Pending, task.ReviewStatus);
    }

    [Fact]
    public async Task Update_RejectedTask_ResubmitsAsPending()
    {
        await using var db = TestHelper.NewDb();
        var admin = TestHelper.AddUser(db, "Admin", "Admin");
        var owner = TestHelper.AddUser(db, "Owner");
        var task = TestHelper.AddTask(db, owner, reviewStatus: TaskReviewStatus.Rejected);
        task.ReviewNote = "Add details.";
        await db.SaveChangesAsync();
        var controller = Create(db);
        TestHelper.Login(controller, owner);

        await controller.Update(task.Id, new TaskRequest
        {
            Title = "Updated task",
            Status = TaskItemStatus.Completed
        }, CancellationToken.None);

        Assert.Equal("Updated task", task.Title);
        Assert.Equal(TaskReviewStatus.Pending, task.ReviewStatus);
        Assert.Null(task.ReviewNote);
        Assert.Equal(TaskItemStatus.ToDo, task.Status);
        Assert.Single(await db.Notifications.ToListAsync(), item => item.RecipientId == admin.Id);
    }

    [Fact]
    public async Task Update_ApprovedTaskContentChange_ReturnsConflict()
    {
        await using var db = TestHelper.NewDb();
        var owner = TestHelper.AddUser(db, "Owner");
        var task = TestHelper.AddTask(
            db, owner, reviewStatus: TaskReviewStatus.Approved, title: "Approved");
        var controller = Create(db);
        TestHelper.Login(controller, owner);

        var result = await controller.Update(task.Id, new TaskRequest
        {
            Title = "Changed",
            Status = TaskItemStatus.ToDo
        }, CancellationToken.None);

        Assert.IsType<ConflictObjectResult>(result.Result);
        Assert.Equal("Approved", task.Title);
    }

    [Fact]
    public async Task Delete_OtherUsersTask_ReturnsNotFound()
    {
        await using var db = TestHelper.NewDb();
        var owner = TestHelper.AddUser(db, "Owner");
        var other = TestHelper.AddUser(db, "Other");
        var task = TestHelper.AddTask(db, owner);
        var controller = Create(db);
        TestHelper.Login(controller, other);

        var result = await controller.Delete(task.Id, CancellationToken.None);

        Assert.IsType<NotFoundObjectResult>(result);
        Assert.Single(await db.Tasks.ToListAsync());
    }
}
