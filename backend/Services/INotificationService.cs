public interface INotificationService
{
    Task NotifyAdminsAsync(int taskId, string title, string message, CancellationToken cancellationToken);
    void NotifyUser(Guid userId, int taskId, string title, string message);
}
