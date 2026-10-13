using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace LogicCommandCenter.Api.Data;

// Migration generation must not boot background integrations or migrate the running application database.
public sealed class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<LogicCommandCenterContext>
{
    public LogicCommandCenterContext CreateDbContext(string[] args) => new(
        new DbContextOptionsBuilder<LogicCommandCenterContext>()
            .UseNpgsql("Host=localhost;Database=design_time_only;Username=unused;Password=unused")
            .Options);
}
