using LogicCommandCenter.Api.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace LogicCommandCenter.Api.Migrations;

// One-time import. Edits and deletions through the blog editor survive
// restarts. This does not schedule any external publishing jobs.
[DbContext(typeof(LogicCommandCenterContext))]
[Migration("20261216002000_AddAutocarArticle")]
public sealed class AddAutocarArticle : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("""
            -- Fresh previews have no OAuth users. Provide a byline with no
            -- login identity or privileges, separate from the owner's address.
            INSERT INTO "Users" ("Id", "Provider", "ProviderId", "Email", "Name", "AvatarUrl", "CreatedAt", "LastLogin", "IsAdmin")
            SELECT '2137bcc6-5c0d-4055-a779-474dae1239ed', 'byline', 'portfolio', 'portfolio@example.invalid',
                   'Oleksandr Vinichenko', '/oleksandr-vinichenko-portrait.jpg', NOW(), NOW(), false
            WHERE NOT EXISTS (SELECT 1 FROM "Users" WHERE "IsAdmin" AND lower("Email") = 'viniwell2807@gmail.com')
              AND NOT EXISTS (SELECT 1 FROM "BlogPosts" WHERE "Slug" = 'autocar-opencv-second-lap')
            ON CONFLICT DO NOTHING;

            INSERT INTO "BlogPosts" ("Id", "Slug", "Title", "Excerpt", "ContentMarkdown", "ImageUrls",
                "Status", "IsPinned", "Tags", "ReadingTimeMinutes", "AuthorId", "CreatedAt", "UpdatedAt", "PublishedAt")
            SELECT '32c16254-bce0-4350-bd6c-5f6b49b4cbe0', 'autocar-opencv-second-lap',
              'The lane detection bug that took 50.17 seconds to find',
              'My 50-second test passed. Nine frames later, AUTOCAR left its lane. Here’s why a good-looking OpenCV curve sent the robot off course and how I changed the test.',
              $article$The first time AUTOCAR #009 left its lane in the simulator, it happened at frame 3,009. My acceptance test stopped at frame 3,000.

            At 60 frames per simulated second, the difference was less than a fifth of a second. I could run the original test all afternoon and get a green result every time.

            ## A curve with too little evidence

            The camera sees the road in perspective. Two parallel lines on the track converge near the top of the image. I use OpenCV to isolate the white markings, then apply a homography to get a top-down view. In that view, I know roughly how many pixels should separate the two lines.

            Every sixth row, I look for a pair of white runs at the expected spacing. I take their midpoint and fit a quadratic through those points. The controller needs the center of the lane a short distance ahead, so it evaluates the curve at that distance.

            A gap in the paint exposed an assumption. Sometimes the camera could still see a sliver of both markings, enough to draw a convincing curve through the last few points. But all those points were close together. A one-pixel change there could swing the prediction much farther down the road.

            When the remaining paint disappeared, the controller held the last command across the gap. It was holding a turn.

            ## When to skip the fit

            I added a check before fitting the curve. There must be at least five midpoints, they must span 35 mm of road, and the distance I want to predict must lie within that span, allowing 5 mm of tolerance.

            ```python
            enough_support = (
                len(centers) >= 5
                and max(forwards) - min(forwards) >= 0.035
                and min(forwards) - 0.005 <= lookahead <= max(forwards) + 0.005
            )
            ```

            The third condition does most of the interesting work. Five points can agree almost perfectly and still tell me very little about what happens beyond the last point. Now the [lane detector](https://gitlab.com/vinipux28/autonomous-car/-/blob/main/autocar/perception.py) can decline to make that prediction. The controller also waits for three reliable frames before resuming lane following.

            ## The second lap is part of the test

            The regression test now covers 160 simulated seconds. In the [recorded run](https://gitlab.com/vinipux28/autonomous-car/-/blob/main/reports/pi5-verification.json), the robot travelled 25.597 m and reacquired the lane four times. Its largest center offset was 7.55 mm, and all four wheel contact points stayed inside the lane.

            I measure frame time separately. After 30 warm-up frames, the [benchmark](https://gitlab.com/vinipux28/autonomous-car/-/blob/main/autocar/validation.py) times 300 steps including simulation, camera projection, perception, control and rendering. On the x86-64 development machine, the 95th percentile was 4.297 ms against a 16.667 ms budget. That timing excludes window presentation. Raspberry Pi performance still needs an on-device measurement.

            The most useful number in the [test history](https://gitlab.com/vinipux28/autonomous-car/-/blob/main/reports/README.md) is still 3,009. It told me exactly where my old test stopped looking.$article$,
              ARRAY['/autocar_viewport.webp'], 1, false, ARRAY['OpenCV', 'Robotics', 'Testing'], 3,
              "Id", NOW(), NOW(), NOW()
            FROM "Users"
            WHERE ("IsAdmin" AND lower("Email") = 'viniwell2807@gmail.com')
               OR ("Id" = '2137bcc6-5c0d-4055-a779-474dae1239ed' AND "Provider" = 'byline')
            ORDER BY "IsAdmin" DESC
            LIMIT 1
            ON CONFLICT DO NOTHING;
            """);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        // Preserve any editorial changes, comments and reactions on rollback.
        migrationBuilder.Sql("""
            DELETE FROM "BlogPosts" AS p
            WHERE p."Id" = '32c16254-bce0-4350-bd6c-5f6b49b4cbe0' AND p."UpdatedAt" = p."CreatedAt"
              AND NOT EXISTS (SELECT 1 FROM "BlogComments" WHERE "PostId" = p."Id")
              AND NOT EXISTS (SELECT 1 FROM "BlogReactions" WHERE "PostId" = p."Id")
              AND NOT EXISTS (SELECT 1 FROM "BlogSocialMetrics" WHERE "PostId" = p."Id");
            DELETE FROM "Users" AS u
            WHERE u."Id" = '2137bcc6-5c0d-4055-a779-474dae1239ed' AND u."Provider" = 'byline'
              AND NOT EXISTS (SELECT 1 FROM "BlogPosts" WHERE "AuthorId" = u."Id");
            """);
    }
}
