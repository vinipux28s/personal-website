using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LogicCommandCenter.Api.Migrations
{
    /// <inheritdoc />
    public partial class BlogPostOrderedImagesAndUploads : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<List<string>>(
                name: "ImageUrls",
                table: "BlogPosts",
                type: "text[]",
                nullable: false,
                defaultValueSql: "'{}'::text[]");

            migrationBuilder.Sql("""
                UPDATE "BlogPosts"
                SET "ImageUrls" = ARRAY(
                    SELECT url
                    FROM (
                        SELECT url, MIN(ord) AS ord
                        FROM unnest(ARRAY["CoverImageUrl", "SocialImageUrl"]) WITH ORDINALITY AS source(url, ord)
                        WHERE url IS NOT NULL AND btrim(url) <> ''
                        GROUP BY url
                    ) AS ordered_urls
                    ORDER BY ord
                )
                WHERE cardinality("ImageUrls") = 0;
                """);

            migrationBuilder.DropColumn(
                name: "CoverImageUrl",
                table: "BlogPosts");

            migrationBuilder.DropColumn(
                name: "SocialImageUrl",
                table: "BlogPosts");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "CoverImageUrl",
                table: "BlogPosts",
                type: "character varying(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SocialImageUrl",
                table: "BlogPosts",
                type: "character varying(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.Sql("""
                UPDATE "BlogPosts"
                SET "CoverImageUrl" = "ImageUrls"[1],
                    "SocialImageUrl" = "ImageUrls"[1]
                WHERE cardinality("ImageUrls") > 0;
                """);

            migrationBuilder.DropColumn(
                name: "ImageUrls",
                table: "BlogPosts");
        }
    }
}
