using Microsoft.EntityFrameworkCore;

public sealed class NotificationService(AppDbContext db) : INotificationService
{
    public async Task NotifyAdminsAsync(
        int taskId, string title, string message, CancellationToken cancellationToken)
    {
        var admins = await db.Users
            .Where(user => user.Role == "Admin")
            .Select(user => user.Id)
            .ToListAsync(cancellationToken);

        foreach (var adminId in admins)
        {
            db.Notifications.Add(new NotificationItem
            {
                RecipientId = adminId,
                TaskId = taskId,
                Title = title,
                Message = message
            });
        }
    }

    public void NotifyUser(Guid userId, int taskId, string title, string message)
    {
        db.Notifications.Add(new NotificationItem
        {
            RecipientId = userId,
            TaskId = taskId,
            Title = title,
            Message = message
        });
    }
}
