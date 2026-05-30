using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace LogicCommandCenter.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddIssueTimelineEvents : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "IssueTimelineEvents",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    IssueId = table.Column<int>(type: "integer", nullable: false),
                    CommentId = table.Column<int>(type: "integer", nullable: true),
                    ReactionId = table.Column<int>(type: "integer", nullable: true),
                    ActorUserId = table.Column<Guid>(type: "uuid", nullable: true),
                    ActorName = table.Column<string>(type: "text", nullable: true),
                    ActorAvatarUrl = table.Column<string>(type: "text", nullable: true),
                    Type = table.Column<string>(type: "text", nullable: false),
                    FromStatus = table.Column<string>(type: "text", nullable: true),
                    ToStatus = table.Column<string>(type: "text", nullable: true),
                    Pinned = table.Column<bool>(type: "boolean", nullable: true),
                    FromAssigneeId = table.Column<Guid>(type: "uuid", nullable: true),
                    FromAssigneeName = table.Column<string>(type: "text", nullable: true),
                    ToAssigneeId = table.Column<Guid>(type: "uuid", nullable: true),
                    ToAssigneeName = table.Column<string>(type: "text", nullable: true),
                    AddedLabels = table.Column<List<string>>(type: "text[]", nullable: false),
                    RemovedLabels = table.Column<List<string>>(type: "text[]", nullable: false),
                    AddedProjects = table.Column<List<string>>(type: "text[]", nullable: false),
                    RemovedProjects = table.Column<List<string>>(type: "text[]", nullable: false),
                    Emoji = table.Column<string>(type: "text", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_IssueTimelineEvents", x => x.Id);
                    table.ForeignKey(
                        name: "FK_IssueTimelineEvents_Comments_IssueId",
                        column: x => x.IssueId,
                        principalTable: "Comments",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_IssueTimelineEvents_IssueId",
                table: "IssueTimelineEvents",
                column: "IssueId");

            migrationBuilder.Sql("""
                WITH RECURSIVE comment_roots AS (
                    SELECT c."Id", c."ParentId", c."Id" AS "IssueId"
                    FROM "Comments" c
                    WHERE c."ParentId" IS NULL

                    UNION ALL

                    SELECT child."Id", child."ParentId", root."IssueId"
                    FROM "Comments" child
                    INNER JOIN comment_roots root ON child."ParentId" = root."Id"
                )
                INSERT INTO "IssueTimelineEvents" (
                    "IssueId",
                    "CommentId",
                    "ReactionId",
                    "ActorUserId",
                    "ActorName",
                    "ActorAvatarUrl",
                    "Type",
                    "AddedLabels",
                    "RemovedLabels",
                    "AddedProjects",
                    "RemovedProjects",
                    "Emoji",
                    "CreatedAt"
                )
                SELECT
                    roots."IssueId",
                    r."CommentId",
                    r."Id",
                    r."UserId",
                    COALESCE(u."Name", r."ReactorName"),
                    u."AvatarUrl",
                    'reaction-added',
                    ARRAY[]::text[],
                    ARRAY[]::text[],
                    ARRAY[]::text[],
                    ARRAY[]::text[],
                    r."Emoji",
                    r."CreatedAt"
                FROM "Reactions" r
                INNER JOIN comment_roots roots ON roots."Id" = r."CommentId"
                LEFT JOIN "Users" u ON u."Id" = r."UserId";
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "IssueTimelineEvents");
        }
    }
}
