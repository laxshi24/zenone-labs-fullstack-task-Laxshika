using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

[ApiController]
[Authorize]
[Route("notifications")]
public class NotificationsController(AppDbContext db) : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue("sub")!);

    [HttpGet]
    public async Task<ActionResult<NotificationListResponse>> GetAll(CancellationToken cancellationToken)
    {
        var notifications = await db.Notifications
            .AsNoTracking()
            .Where(notification => notification.RecipientId == UserId)
            .OrderByDescending(notification => notification.CreatedAt)
            .Take(50)
            .Select(notification => new NotificationResponse(
                notification.Id,
                notification.TaskId,
                notification.Title,
                notification.Message,
                notification.IsRead,
                notification.CreatedAt))
            .ToListAsync(cancellationToken);
        var unreadCount = await db.Notifications.CountAsync(
            notification => notification.RecipientId == UserId && !notification.IsRead,
            cancellationToken);

        return Ok(new NotificationListResponse(notifications, unreadCount));
    }

    [HttpPatch("{id:int}/read")]
    public async Task<IActionResult> MarkRead(int id, CancellationToken cancellationToken)
    {
        var notification = await db.Notifications.FirstOrDefaultAsync(
            item => item.Id == id && item.RecipientId == UserId, cancellationToken);
        if (notification is null) return NotFound(new { message = "Notification not found." });

        notification.IsRead = true;
        await db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpPatch("read-all")]
    public async Task<IActionResult> MarkAllRead(CancellationToken cancellationToken)
    {
        await db.Notifications
            .Where(notification => notification.RecipientId == UserId && !notification.IsRead)
            .ExecuteUpdateAsync(update => update.SetProperty(notification => notification.IsRead, true),
                cancellationToken);
        return NoContent();
    }
}

public sealed record NotificationResponse(
    int Id, int? TaskId, string Title, string Message, bool IsRead, DateTime CreatedAt);

public sealed record NotificationListResponse(
    List<NotificationResponse> Items, int UnreadCount);
