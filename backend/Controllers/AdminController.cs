using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("admin")]
public class AdminController(AppDbContext db, INotificationService notifications) : ControllerBase
{
    [HttpGet("dashboard")]
    public async Task<ActionResult<AdminDashboardResponse>> GetDashboard(CancellationToken cancellationToken)
    {
        var tasks = db.Tasks.AsNoTracking();
        var summary = new AdminDashboardResponse(
            await db.Users.CountAsync(user => user.Role == "User", cancellationToken),
            await tasks.CountAsync(cancellationToken),
            await tasks.CountAsync(task => task.ReviewStatus == TaskReviewStatus.Pending, cancellationToken),
            await tasks.CountAsync(task => task.ReviewStatus == TaskReviewStatus.Approved, cancellationToken),
            await tasks.CountAsync(task => task.ReviewStatus == TaskReviewStatus.Rejected, cancellationToken));

        return Ok(summary);
    }

    [HttpGet("tasks")]
    public async Task<ActionResult<PagedResult<TaskResponse>>> GetTasks(
        [FromQuery] TaskReviewStatus? reviewStatus,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        CancellationToken cancellationToken = default)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var query = db.Tasks.AsNoTracking().AsQueryable();
        if (reviewStatus.HasValue)
            query = query.Where(task => task.ReviewStatus == reviewStatus.Value);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = $"%{search.Trim()}%";
            query = query.Where(task => EF.Functions.ILike(task.Title, pattern) ||
                EF.Functions.ILike(task.User.Name, pattern) ||
                (task.Description != null && EF.Functions.ILike(task.Description, pattern)));
        }

        var total = await query.CountAsync(cancellationToken);
        var items = await query.OrderByDescending(task => task.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(task => new TaskResponse(
                task.Id, task.Title, task.Description, task.Status, task.ReviewStatus,
                task.ReviewNote, task.ReviewedAt, task.DueDate, task.CreatedAt, task.User.Name))
            .ToListAsync(cancellationToken);

        return Ok(new PagedResult<TaskResponse>(items, total, page, pageSize));
    }

    [HttpPut("tasks/{id:int}")]
    public async Task<ActionResult<TaskResponse>> UpdateTask(
        int id, TaskRequest request, CancellationToken cancellationToken)
    {
        var task = await db.Tasks.Include(item => item.User)
            .FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (task is null) return NotFound(new { message = "Task not found." });

        task.Title = request.Title.Trim();
        task.Description = request.Description?.Trim();
        task.Status = request.Status;
        task.DueDate = request.DueDate;
        notifications.NotifyUser(task.UserId, task.Id, "Task updated by admin",
            $"An administrator updated \"{task.Title}\".");
        await db.SaveChangesAsync(cancellationToken);

        return Ok(TaskResponse.From(task, task.User.Name));
    }

    [HttpPatch("tasks/{id:int}/review")]
    public async Task<ActionResult<TaskResponse>> ReviewTask(
        int id, TaskReviewRequest request, CancellationToken cancellationToken)
    {
        if (request.ReviewStatus is not (TaskReviewStatus.Approved or TaskReviewStatus.Rejected))
            return BadRequest(new { message = "Choose Approved or Rejected." });
        if (request.ReviewStatus == TaskReviewStatus.Rejected &&
            string.IsNullOrWhiteSpace(request.ReviewNote))
            return BadRequest(new { message = "A reason is required when rejecting a task." });

        var task = await db.Tasks.Include(item => item.User)
            .FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (task is null) return NotFound(new { message = "Task not found." });
        if (task.ReviewStatus != TaskReviewStatus.Pending)
            return Conflict(new { message = "Only pending tasks can be reviewed." });

        task.ReviewStatus = request.ReviewStatus;
        task.ReviewNote = request.ReviewNote?.Trim();
        task.ReviewedAt = DateTime.UtcNow;

        var decision = request.ReviewStatus == TaskReviewStatus.Approved ? "approved" : "rejected";
        var message = request.ReviewStatus == TaskReviewStatus.Approved
            ? $"Your task \"{task.Title}\" has been approved."
            : $"Your task \"{task.Title}\" was rejected. Open it to view the admin's feedback.";
        notifications.NotifyUser(task.UserId, task.Id, $"Task {decision}", message);

        await db.SaveChangesAsync(cancellationToken);
        return Ok(TaskResponse.From(task, task.User.Name));
    }
}

public sealed record AdminDashboardResponse(
    int TotalUsers, int TotalTasks, int PendingTasks, int ApprovedTasks, int RejectedTasks);

public sealed record TaskReviewRequest
{
    [System.ComponentModel.DataAnnotations.Required]
    public required TaskReviewStatus ReviewStatus { get; init; }

    [System.ComponentModel.DataAnnotations.StringLength(1000)]
    public string? ReviewNote { get; init; }
}
