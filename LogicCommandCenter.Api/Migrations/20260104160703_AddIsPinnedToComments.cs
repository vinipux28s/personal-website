using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LogicCommandCenter.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddIsPinnedToComments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsPinned",
                table: "Comments",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsPinned",
                table: "Comments");
        }
    }
}
