public class NotificationItem
{
    public int Id { get; set; }
    public Guid RecipientId { get; set; }
    public User Recipient { get; set; } = null!;
    public int? TaskId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public bool IsRead { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
