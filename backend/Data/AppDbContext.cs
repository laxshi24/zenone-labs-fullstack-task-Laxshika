using Microsoft.EntityFrameworkCore;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<TaskItem> Tasks => Set<TaskItem>();
    public DbSet<NotificationItem> Notifications => Set<NotificationItem>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>(e =>
        {
            e.HasIndex(u => u.Email).IsUnique();
            e.Property(u => u.Name).HasMaxLength(100).IsRequired();
            e.Property(u => u.Email).HasMaxLength(200).IsRequired();
            e.Property(u => u.Role).HasMaxLength(20);
        });

        b.Entity<TaskItem>(e =>
        {
            e.Property(t => t.Title).HasMaxLength(200).IsRequired();
            e.Property(t => t.Description).HasMaxLength(2000);
            e.Property(t => t.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(t => t.ReviewStatus).HasConversion<string>().HasMaxLength(20)
                .HasDefaultValue(TaskReviewStatus.Pending);
            e.Property(t => t.ReviewNote).HasMaxLength(1000);
            e.HasOne(t => t.User).WithMany(u => u.Tasks)
             .HasForeignKey(t => t.UserId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(t => t.UserId);
            e.HasIndex(t => t.ReviewStatus);
        });

        b.Entity<NotificationItem>(e =>
        {
            e.Property(n => n.Title).HasMaxLength(120).IsRequired();
            e.Property(n => n.Message).HasMaxLength(500).IsRequired();
            e.HasOne(n => n.Recipient).WithMany()
             .HasForeignKey(n => n.RecipientId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(n => new { n.RecipientId, n.IsRead, n.CreatedAt });
        });
    }
}