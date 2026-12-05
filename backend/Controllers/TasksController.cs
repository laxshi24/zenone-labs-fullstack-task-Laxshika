using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

[ApiController]
[Authorize]
[Route("tasks")]
public class TasksController(AppDbContext db) : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue("sub")!);
    private string UserName => User.FindFirstValue("name") ?? "";
    private bool IsAdmin => User.IsInRole("Admin");

    // GET /tasks?status=ToDo&search=abc&page=1&pageSize=10
    [HttpGet]
    public async Task<ActionResult<PagedResult<TaskResponse>>> GetAll(
        [FromQuery] TaskItemStatus? status, [FromQuery] string? search,
        [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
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

        var total = await q.CountAsync();
        var items = await q.OrderByDescending(t => t.CreatedAt)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(t => new TaskResponse(t.Id, t.Title, t.Description, t.Status,
                                          t.DueDate, t.CreatedAt, t.User.Name))
            .ToListAsync();

        return Ok(new PagedResult<TaskResponse>(items, total, page, pageSize));
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<TaskResponse>> GetById(int id)
    {
        var task = await FindAsync(id);
        return task is null ? NotFound(new { message = "Task not found." })
                            : Ok(TaskResponse.From(task, task.User.Name));
    }

    [HttpPost]
    public async Task<ActionResult<TaskResponse>> Create(TaskRequest req)
    {
        var task = new TaskItem
        {
            Title = req.Title.Trim(),
            Description = req.Description?.Trim(),
            Status = req.Status,
            DueDate = req.DueDate,
            UserId = UserId
        };
        db.Tasks.Add(task);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = task.Id },
                               TaskResponse.From(task, UserName));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<TaskResponse>> Update(int id, TaskRequest req)
    {
        var task = await FindAsync(id);
        if (task is null) return NotFound(new { message = "Task not found." });

        task.Title = req.Title.Trim();
        task.Description = req.Description?.Trim();
        task.Status = req.Status;
        task.DueDate = req.DueDate;
        await db.SaveChangesAsync();

        return Ok(TaskResponse.From(task, task.User.Name));
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var task = await FindAsync(id);
        if (task is null) return NotFound(new { message = "Task not found." });

        db.Tasks.Remove(task);
        await db.SaveChangesAsync();
        return NoContent();
    }

    // Owner-or-admin check; other users' tasks -> 404
    private Task<TaskItem?> FindAsync(int id) =>
        db.Tasks.Include(t => t.User)
          .FirstOrDefaultAsync(t => t.Id == id && (IsAdmin || t.UserId == UserId));
}