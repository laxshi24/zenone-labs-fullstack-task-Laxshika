using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

[ApiController]
[Authorize]
[Route("tasks")]
public class TasksController(AppDbContext db, INotificationService notifications) : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue("sub")!);
    private string UserName => User.FindFirstValue("name") ?? "";
    private bool IsAdmin => User.IsInRole("Admin");

    // GET /tasks?status=ToDo&search=abc&page=1&pageSize=10
    [HttpGet]
    public async Task<ActionResult<PagedResult<TaskResponse>>> GetAll(
        [FromQuery] TaskItemStatus? status, [FromQuery] string? search,
        [FromQuery] int page = 1, [FromQuery] int pageSize = 10,
        CancellationToken cancellationToken = default)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var q = db.Tasks.AsNoTracking().AsQueryable();
        if (!IsAdmin) q = q.Where(t => t.UserId == UserId);   // admin sees all
        if (status.HasValue) q = q.Where(t => t.Status == status.Value);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = $"%{search.Trim()}%";
            q = q.Where(t => EF.Functions.ILike(t.Title, pattern) ||
                             (t.Description != null && EF.Functions.ILike(t.Description, pattern)));
        }

        var total = await q.CountAsync(cancellationToken);
        var items = await q.OrderByDescending(t => t.CreatedAt)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(t => new TaskResponse(t.Id, t.Title, t.Description, t.Status,
                t.ReviewStatus, t.ReviewNote, t.ReviewedAt, t.DueDate, t.CreatedAt, t.User.Name))
            .ToListAsync(cancellationToken);

        return Ok(new PagedResult<TaskResponse>(items, total, page, pageSize));
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<TaskResponse>> GetById(int id, CancellationToken cancellationToken)
    {
        var task = await FindAsync(id, cancellationToken);
        return task is null ? NotFound(new { message = "Task not found." })
                            : Ok(TaskResponse.From(task, task.User.Name));
    }

    [HttpPost]
    public async Task<ActionResult<TaskResponse>> Create(TaskRequest req, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var task = new TaskItem
        {
            Title = req.Title.Trim(),
            Description = req.Description?.Trim(),
            Status = TaskItemStatus.ToDo,
            ReviewStatus = TaskReviewStatus.Pending,
            DueDate = req.DueDate,
            UserId = UserId
        };
        db.Tasks.Add(task);
        await db.SaveChangesAsync(cancellationToken);
        await notifications.NotifyAdminsAsync(task.Id, "Task submitted for review",
            $"{UserName} submitted \"{task.Title}\" for approval.", cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return CreatedAtAction(nameof(GetById), new { id = task.Id },
                               TaskResponse.From(task, UserName));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<TaskResponse>> Update(
        int id, TaskRequest req, CancellationToken cancellationToken)
    {
        var task = await FindAsync(id, cancellationToken);
        if (task is null) return NotFound(new { message = "Task not found." });

        if (!IsAdmin && task.ReviewStatus == TaskReviewStatus.Approved &&
            (task.Title != req.Title.Trim() ||
             task.Description != req.Description?.Trim() ||
             task.DueDate != req.DueDate))
            return Conflict(new { message = "Approved task details can only be changed by an admin." });

        var wasRejected = !IsAdmin && task.ReviewStatus == TaskReviewStatus.Rejected;
        task.Title = req.Title.Trim();
        task.Description = req.Description?.Trim();
        if (IsAdmin || task.ReviewStatus == TaskReviewStatus.Approved)
            task.Status = req.Status;
        task.DueDate = req.DueDate;
        if (wasRejected)
        {
            task.ReviewStatus = TaskReviewStatus.Pending;
            task.ReviewNote = null;
            task.ReviewedAt = null;
            await notifications.NotifyAdminsAsync(task.Id, "Task resubmitted for review",
                $"{UserName} updated and resubmitted \"{task.Title}\".", cancellationToken);
        }

        await db.SaveChangesAsync(cancellationToken);

        return Ok(TaskResponse.From(task, task.User.Name));
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        var task = await FindAsync(id, cancellationToken);
        if (task is null) return NotFound(new { message = "Task not found." });

        db.Tasks.Remove(task);
        await db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    // Owner-or-admin check; other users' tasks -> 404
    private Task<TaskItem?> FindAsync(int id, CancellationToken cancellationToken) =>
        db.Tasks.Include(t => t.User)
          .FirstOrDefaultAsync(t => t.Id == id && (IsAdmin || t.UserId == UserId), cancellationToken);
}