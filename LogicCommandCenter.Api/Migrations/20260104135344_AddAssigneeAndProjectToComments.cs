using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LogicCommandCenter.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddAssigneeAndProjectToComments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "AssigneeId",
                table: "Comments",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Project",
                table: "Comments",
                type: "text",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Comments_AssigneeId",
                table: "Comments",
                column: "AssigneeId");

            migrationBuilder.AddForeignKey(
                name: "FK_Comments_Users_AssigneeId",
                table: "Comments",
                column: "AssigneeId",
                principalTable: "Users",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Comments_Users_AssigneeId",
                table: "Comments");

            migrationBuilder.DropIndex(
                name: "IX_Comments_AssigneeId",
                table: "Comments");

            migrationBuilder.DropColumn(
                name: "AssigneeId",
                table: "Comments");

            migrationBuilder.DropColumn(
                name: "Project",
                table: "Comments");
        }
    }
}
