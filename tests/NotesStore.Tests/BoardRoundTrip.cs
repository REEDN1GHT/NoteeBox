using NoteeBox.Desktop.Data;

internal static class BoardRoundTrip
{
    internal static void Run(string directory)
    {
        void Expect(bool result, string label) { if (!result) throw new Exception(label); Console.WriteLine($"OK {label}"); }
        void Reject<T>(Action action) where T : Exception
        { try { action(); } catch (T) { return; } throw new Exception($"Expected {typeof(T).Name}"); }

        var boards = Path.Combine(directory, "boards");
        Directory.CreateDirectory(boards);
        const string id = "2026-01-19";
        File.WriteAllText(Path.Combine(boards, id + ".json"),
            """{"revision":7,"cards":[{"id":"a","text":"old","x":0,"y":0,"color":"yellow"}],"connections":[]}""");
        var store = new BoardStore(directory);
        var old = store.Get(id);
        Expect(old.Day == id && old.Cards[0].Shape is null, "Legacy dated sticky remains readable");
        BoardCard[] cards = [..old.Cards, new("b","Check",250,0,"blue","decision"),new("c","Finish",500,0,"mint","terminal")];
        BoardConnection[] edges = [new("a","b"),new("b","c","Yes",true,true)];
        BoardStroke[] ink = [new("p",[new(1,-2),new(10,20)],"#6355cc",4,true)];
        var saved = store.Save(id, new(old.Revision,cards,edges,ink));
        store = new BoardStore(directory);
        var read = store.Get(id);
        Expect(read.Cards[0].Text == "old" && read.Cards[1].Shape == "decision"
            && read.Connections[1] == edges[1] && read.Strokes![0].Marker && read.Strokes[0].Points.SequenceEqual(ink[0].Points),
            "Flowchart, label and pencil survive process restart");
        Expect(store.List().Single(b=>b.Id == id).Count == 4, "Library counts ink");
        Reject<InvalidOperationException>(()=>store.Save(id,new(saved.Revision,cards,edges)));
        Reject<InvalidOperationException>(()=>store.Save(id,new(old.Revision,cards,edges,ink)));
        Reject<ArgumentException>(()=>store.Save(id,new(saved.Revision,cards,edges,[ink[0] with { Width = 0 }])));
        Reject<ArgumentException>(()=>store.Save(id,new(saved.Revision,cards,[new("a","missing")],ink)));
        Reject<ArgumentException>(()=>store.Save(id,new(saved.Revision,cards,[new("a","b",Elbow:true)],ink)));
        Reject<ArgumentException>(()=>store.Save(id,new(saved.Revision,cards,[new("a","b"),new("a","b","again")],ink)));
        Reject<ArgumentException>(()=>store.Save(id,new(saved.Revision,[cards[0] with {Shape="unknown"}],[],[])));
        Expect(store.Get(id).Revision == saved.Revision, "Rejected board writes preserve old version");
        store.Save(id,new(saved.Revision,cards,edges,[]));
        Expect(store.Get(id).Strokes?.Length == 0, "Undo pencil stroke survives reload");
        var text = new BoardCard("t", "An independent note\nwith two lines", 40, -180, "paper", "text");
        var beforeText = store.Get(id);
        var withText = store.Save(id, new(beforeText.Revision, [..cards, text], [..edges, new("t","a",Directed:true)], []));
        store = new BoardStore(directory);
        Expect(store.Get(id).Cards[^1] == text && store.Get(id).Connections[^1].From == text.Id
            && store.List().Single(b => b.Id == id).Count == 4, "Canvas text, position and connection survive reload");
        store.Save(id, new(withText.Revision, cards, edges, []));
        Expect(store.Get(id).Cards.Length == 3 && store.Get(id).Connections.SequenceEqual(edges),
            "Removing canvas text preserves existing objects and arrows");
        var beforeFrame = store.Get(id);
        var frame = new BoardFrame("f", "Release process", -120, -180, 850, 530);
        var withFrame = store.Save(id, new(beforeFrame.Revision, cards, edges, ink, [frame]));
        store = new BoardStore(directory);
        Expect(store.Get(id).Frames!.Single() == frame && store.List().Single(b => b.Id == id).Count == 5,
            "Named frame geometry survives reload and counts in the library");
        Reject<InvalidOperationException>(() => store.Save(id, new(withFrame.Revision, cards, edges, ink)));
        Reject<ArgumentException>(() => store.Save(id, new(withFrame.Revision, cards, edges, ink, [frame with { X = 100000 }])));
        Reject<ArgumentException>(() => store.Save(id, new(withFrame.Revision, cards, edges, ink, [frame with { Width = 15 }])));
        Reject<ArgumentException>(() => store.Save(id, new(withFrame.Revision, cards, edges, ink, [frame with { Id = cards[0].Id }])));
        Expect(store.Get(id).Revision == withFrame.Revision, "Old requests and invalid frames cannot overwrite the board");
        var without = store.Save(id, new(withFrame.Revision, cards, edges, ink, []));
        Expect(without.Frames!.Length == 0 && without.Cards.SequenceEqual(cards) && without.Connections.SequenceEqual(edges)
            && without.Strokes!.Single().Id == ink[0].Id, "Removing a frame leaves cards, connections and drawing intact");
        Expect(without.Groups is null, "Old board JSON defaults to no groups");
        var group = new BoardGroup("g", ["a","t"]);
        BoardCard[] groupedCards = [..cards, text];
        var grouped = store.Save(id, new(without.Revision, groupedCards, edges, ink, [], [group]));
        store = new BoardStore(directory);
        Expect(store.Get(id).Groups!.Single().Members.SequenceEqual(group.Members)
            && store.List().Single(b => b.Id == id).Count == 5, "Sticky and canvas text persist as one group without double-counting");
        Reject<InvalidOperationException>(() => store.Save(id, new(grouped.Revision, groupedCards, edges, ink, [])));
        Reject<ArgumentException>(() => store.Save(id, new(grouped.Revision, groupedCards, edges, ink, [], [group with { Members = ["a","a"] }])));
        Reject<ArgumentException>(() => store.Save(id, new(grouped.Revision, groupedCards, edges, ink, [], [group, new("h", ["c","t"])])));
        Reject<ArgumentException>(() => store.Save(id, new(grouped.Revision, groupedCards, edges, ink, [], [group, new("h", ["b","g"])])));
        Reject<ArgumentException>(() => store.Save(id, new(grouped.Revision, groupedCards, edges, ink, [], [group with { Id = ink[0].Id }])));
        Expect(store.Get(id).Revision == grouped.Revision, "Unsupported or invalid group writes leave the board intact");
        var ungrouped = store.Save(id, new(grouped.Revision, groupedCards, edges, ink, [], []));
        Expect(ungrouped.Groups!.Length == 0 && ungrouped.Cards.SequenceEqual(groupedCards)
            && ungrouped.Connections.SequenceEqual(edges) && ungrouped.Strokes!.Single().Id == ink[0].Id,
            "Removing a group leaves cards, text, connections and ink intact");
        Expect(ungrouped.LockedIds is null, "Legacy boards contain no locks");
        var reordered = groupedCards.Reverse().ToArray();
        var locked = store.Save(id, new(ungrouped.Revision, reordered, edges, ink, [frame], [group], ["t","a","f"]));
        store = new BoardStore(directory);
        var reopened = store.Get(id);
        Expect(reopened.LockedIds!.SequenceEqual(new[] {"t","a","f"}) && reopened.Cards.SequenceEqual(reordered)
            && reopened.Frames!.Single() == frame && reopened.Connections.SequenceEqual(edges)
            && reopened.Groups!.Single().Members.SequenceEqual(group.Members), "Locks and card stacking survive restart without changing arrows or groups");
        Reject<InvalidOperationException>(() => store.Save(id, new(locked.Revision, reordered, edges, ink, [frame], [group])));
        foreach (var bad in new string[][] { ["a","a"], ["missing"], ["p"], ["g"] })
            Reject<ArgumentException>(() => store.Save(id, new(locked.Revision, reordered, edges, ink, [frame], [group], bad)));
        Expect(store.Get(id).Revision == locked.Revision, "Legacy saves and invalid lock IDs cannot erase lock information");
        var unlocked = store.Save(id, new(locked.Revision, reordered, edges, ink, [frame], [group], []));
        Expect(unlocked.LockedIds!.Length == 0 && unlocked.Cards.SequenceEqual(reordered), "Unlocking preserves stacking and content");
        Expect(old.Cards[0].Width is null && old.Cards[0].Height is null && old.Cards[0].Rotation is null,
            "Legacy geometry defaults remain implicit");
        var resized = reordered.Select((card, index) => index == 0 ? card with { Width = 325, Height = 91, Rotation = -22.5, Shape = "hexagon" } : card).ToArray();
        var geometry = store.Save(id, new(unlocked.Revision, resized, edges, ink, [frame], [group], [], GeometryVersion:1));
        store = new BoardStore(directory);
        Expect(store.Get(id).Cards[0] == resized[0] && store.List().Single(b => b.Id == id).Preview[0] == resized[0],
            "Resized rotated shapes survive restart and library preview");
        Reject<InvalidOperationException>(() => store.Save(id, new(geometry.Revision, reordered, edges, ink, [frame], [group], [])));
        foreach (var bad in new[] { resized[0] with { Width = 63 }, resized[0] with { Height = 4001 }, resized[0] with { Rotation = 181 }, resized[0] with { Rotation = double.NaN } })
            Reject<ArgumentException>(() => store.Save(id, new(geometry.Revision, [bad, ..resized.Skip(1)], edges, ink, [frame], [group], [], GeometryVersion:1)));
        Expect(store.Get(id).Revision == geometry.Revision, "Invalid geometry or stale client preserves stored content");
        Reject<KeyNotFoundException>(() => store.GetView(id));
        var view = new BoardView(275.5, -63, 24.9, false);
        store.SaveView(id, view);
        store = new BoardStore(directory);
        Expect(store.GetView(id) == view && store.Get(id).Revision == geometry.Revision,
            "Camera persists across new processes without changing board revision");
        Reject<ArgumentException>(() => store.SaveView(id, view with { Zoom = 0 }));
        Reject<ArgumentException>(() => store.SaveView(id, view with { Cx = double.PositiveInfinity }));
        Reject<ArgumentException>(() => store.SaveView("../unsafe", view));
        Reject<KeyNotFoundException>(() => store.SaveView("2026-01-20", view));
        Expect(store.GetView(id) == view && store.List().Single(b => b.Id == id).Revision == geometry.Revision,
            "Invalid camera writes cannot overwrite saved view");
    }
}
