using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LogicCommandCenter.Api.Migrations
{
    /// <inheritdoc />
    public partial class RemoveLastCompletedFromTasks : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "LastCompleted",
                table: "Tasks");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "LastCompleted",
                table: "Tasks",
                type: "timestamp with time zone",
                nullable: true);
        }
    }
}
