using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LogicCommandCenter.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddMultipleLabelsAndProjects : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // 1. Add new columns as nullable
            migrationBuilder.AddColumn<List<string>>(
                name: "Labels",
                table: "Comments",
                type: "text[]",
                nullable: true);

            migrationBuilder.AddColumn<List<string>>(
                name: "Projects",
                table: "Comments",
                type: "text[]",
                nullable: true);

            // 2. Migrate data
            migrationBuilder.Sql("UPDATE \"Comments\" SET \"Labels\" = ARRAY[\"Label\"]");
            migrationBuilder.Sql("UPDATE \"Comments\" SET \"Projects\" = CASE WHEN \"Project\" IS NOT NULL THEN ARRAY[\"Project\"] ELSE ARRAY[]::text[] END");

            // 3. Make columns non-nullable
            migrationBuilder.AlterColumn<List<string>>(
                name: "Labels",
                table: "Comments",
                type: "text[]",
                nullable: false,
                defaultValue: new List<string>(),
                oldClrType: typeof(List<string>),
                oldType: "text[]",
                oldNullable: true);

            migrationBuilder.AlterColumn<List<string>>(
                name: "Projects",
                table: "Comments",
                type: "text[]",
                nullable: false,
                defaultValue: new List<string>(),
                oldClrType: typeof(List<string>),
                oldType: "text[]",
                oldNullable: true);

            // 4. Drop old columns
            migrationBuilder.DropColumn(
                name: "Label",
                table: "Comments");

            migrationBuilder.DropColumn(
                name: "Project",
                table: "Comments");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Labels",
                table: "Comments");

            migrationBuilder.DropColumn(
                name: "Projects",
                table: "Comments");

            migrationBuilder.AddColumn<string>(
                name: "Label",
                table: "Comments",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "Project",
                table: "Comments",
                type: "text",
                nullable: true);
        }
    }
}
