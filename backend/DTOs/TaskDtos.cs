using System.ComponentModel.DataAnnotations;

public class TaskRequest
{
    [Required, StringLength(200, MinimumLength = 1)]
    public string Title { get; set; } = string.Empty;

    [StringLength(2000)]
    public string? Description { get; set; }

    [EnumDataType(typeof(TaskItemStatus))]
    public TaskItemStatus Status { get; set; } = TaskItemStatus.ToDo;

    public DateOnly? DueDate { get; set; }
}

public record TaskResponse(
    int Id, string Title, string? Description, TaskItemStatus Status,
    DateOnly? DueDate, DateTime CreatedAt, string OwnerName)
{
    public static TaskResponse From(TaskItem t, string owner) =>
        new(t.Id, t.Title, t.Description, t.Status, t.DueDate, t.CreatedAt, owner);
}

public record PagedResult<T>(List<T> Items, int TotalCount, int Page, int PageSize);