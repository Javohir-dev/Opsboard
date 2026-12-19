import time
import unittest
from unittest import mock

import config as cfg
import notify


def run(status="done", outcome=None, result=""):
    return {"id": "r1", "iid": 7, "name": "fix !7", "status": status, "outcome": outcome, "result": result}


class NotifyTest(unittest.TestCase):
    def setUp(self):
        notify.clear()
        notify._last_alerting_page = 0.0
        p = mock.patch.object(notify, "os_notify")
        self.os_notify = p.start()
        self.addCleanup(p.stop)
        q = mock.patch.object(notify, "play_sound")
        self.sound = q.start()
        self.addCleanup(q.stop)
        cfg.set("notify.sound", None, "user")

    def test_one_unread_item_per_run(self):
        notify.run_finished(run(), "Fix totals")
        notify.mark_read()
        notify.run_finished(run(status="error", result="boom\nlast line"))
        items = notify.load()
        self.assertEqual(len(items), 1)
        self.assertEqual((items[0]["status"], items[0]["error"], items[0]["read"]), ("error", "last line", False))

    def test_desktop_alert_only_without_an_alerting_page(self):
        notify.run_finished(run())
        self.assertEqual(self.os_notify.call_count, 1)
        notify.page_seen(False)
        notify.run_finished(run())
        self.assertEqual(self.os_notify.call_count, 2)
        notify.page_seen(True)
        notify.run_finished(run())
        self.assertEqual(self.os_notify.call_count, 2)
        notify._last_alerting_page = time.time() - notify.PAGE_GONE - 1
        notify.run_finished(run())
        self.assertEqual(self.os_notify.call_count, 3)

    def test_text(self):
        o = {"status": "pushed", "commit": "a1b2c3d", "threads": {"resolved": 3, "open": 0}, "checks": "tests 4/4"}
        self.assertEqual(notify.text(notify.run_finished(run(outcome=o))), ("Fix pushed · !7", "a1b2c3d · threads 3 resolved · 0 open · tests 4/4"))
        self.assertEqual(notify.text(notify.run_finished(run(outcome={"status": "stopped", "note": "conflict"})))[0], "Fix stopped · !7")
        self.assertEqual(notify.text(notify.run_finished(run(status="error", result="  ")))[1], "the run ended with an error")

    def test_sound_unless_switched_off(self):
        notify.run_finished(run())
        notify.run_finished(run(status="error"))
        self.assertEqual([c.args for c in self.sound.call_args_list], [(False,), (True,)])
        cfg.set("notify.sound", False, "user")
        notify.run_finished(run())
        self.assertEqual(self.sound.call_count, 2)

    def test_only_merges_and_runs_get_the_loud_sound(self):
        cfg.set("notify.sound", True, "user")
        for kind in ("merged", "thread", "multica"):
            notify._publish({"id": kind, "kind": kind, "nid": kind, "status": "done", "issue": "ISS-1", "head": "h", "body": "b", "at": 0, "read": False}, "nid")
        notify.run_finished(run())
        self.assertEqual([c.kwargs.get("soft") for c in self.sound.call_args_list], [False, True, False])

    def test_multica_is_silent_and_keeps_its_own_text(self):
        cfg.set("notify.sound", True, "user")
        with mock.patch.object(notify, "os_notify") as osn:
            notify._publish({"id": "m", "kind": "multica", "nid": "m", "status": "done", "issue": "ISS-1", "head": "Agent run failed · ISS-1", "body": "b", "at": 0, "read": False}, "nid")
            notify._publish({"id": "t", "kind": "thread", "nid": "t", "status": "done", "iid": 7, "head": "New thread · !7", "body": "x", "at": 0, "read": False}, "nid")
        self.assertEqual(self.sound.call_count, 1)
        self.assertEqual([c.args for c in osn.call_args_list], [("New thread · !7", "x")])
        self.assertEqual(notify.load()[1]["head"], "Agent run failed · ISS-1")

    def test_chosen_sounds_and_fixed_warning(self):
        cfg.set("notify.sound_main", "Hero", "user")
        cfg.set("notify.sound_other", "Purr", "user")
        self.assertTrue(notify.mac_sound().endswith("/Hero.aiff"))
        self.assertTrue(notify.mac_sound(soft=True).endswith("/Purr.aiff"))
        self.assertTrue(notify.mac_sound(bad=True).endswith("/Basso.aiff"))
        cfg.set("notify.sound_other", "../../evil", "user")
        self.assertTrue(notify.mac_sound(soft=True).endswith("/Pop.aiff"))
        self.assertGreaterEqual(len(notify.SOUND_CHOICES), 5)

    def test_new_threads_can_be_switched_off(self):
        def mr(*heads):
            return [{"iid": 9, "title": "T", "state": "opened", "_threads": [{"id": h, "author": "Ann", "username": "ann", "body": "b"} for h in heads]}]

        notify.SEEN_FILE.unlink(missing_ok=True)
        notify.new_threads(mr("t1"), "dev")
        cfg.set("notify.threads", False, "user")
        self.addCleanup(cfg.set, "notify.threads", None, "user")
        self.assertEqual(notify.new_threads(mr("t1", "t2"), "dev"), [])
        self.assertEqual([x for x in notify.load() if x["kind"] == "thread"], [])
        cfg.set("notify.threads", None, "user")
        self.assertEqual([t["id"] for t in notify.new_threads(mr("t1", "t2", "t3"), "dev")], ["t3"])
        self.assertEqual([x["thread_id"] for x in notify.load() if x["kind"] == "thread"], ["t3"])

    def test_new_threads_after_the_first_look(self):
        notify.SEEN_FILE.unlink(missing_ok=True)
        head = lambda tid, who="lena": {"id": tid, "author": who.title(), "username": who, "body": "why?", "path": "a/b.py", "line": 3}  # noqa: E731
        mr = lambda *heads: [{"iid": 7, "title": "Fix", "state": "opened", "_threads": list(heads)}]  # noqa: E731
        self.assertEqual(notify.new_threads(mr(head("t1")), "dev"), [])
        self.assertEqual(notify.new_threads(mr(head("t1")), "dev"), [])
        fresh = notify.new_threads(mr(head("t1"), head("t2"), head("t3", "dev")), "dev")
        self.assertEqual([t["id"] for t in fresh], ["t2"])
        item = notify.load()[0]
        self.assertEqual((item["kind"], item["thread_id"], item["iid"]), ("thread", "t2", 7))
        self.assertEqual(notify.text(item), ("New thread · !7 · b.py:3", "Lena: why?"))
        self.assertEqual(notify.new_threads(mr(head("t1"), head("t2")), "dev"), [])

    def test_a_new_request_is_only_remembered(self):
        notify.SEEN_FILE.unlink(missing_ok=True)
        notify.new_threads([], "dev")
        rows = [{"iid": 9, "state": "opened", "_threads": [{"id": "x", "username": "lena"}]}]
        self.assertEqual(notify.new_threads(rows, "dev"), [])
        self.assertNotIn("_threads", rows[0])

    def test_merged_after_open(self):
        notify.STATES_FILE.unlink(missing_ok=True)
        mr = lambda state: [{"iid": 7, "title": "Fix", "state": state, "merged_by": "Max", "source": "f", "target": "main", "url": "https://gl/7"}]  # noqa: E731
        self.assertEqual(notify.merged(mr("merged")), [])
        notify.STATES_FILE.unlink()
        notify.merged(mr("opened"))
        self.assertEqual([m["iid"] for m in notify.merged(mr("merged"))], [7])
        item = notify.load()[0]
        self.assertEqual((item["kind"], item["merged_by"]), ("merged", "Max"))
        self.assertEqual(notify.text(item), ("Merged · !7", "Fix — by Max"))
        self.assertEqual(notify.merged(mr("merged")), [])

    def test_battery_low_once_until_it_recovers(self):
        notify._battery["low"] = False
        mac = lambda level, st="discharging": {"battery": level, "battery_state": st, "power": "Battery" if st == "discharging" else "AC"}  # noqa: E731
        self.assertIsNone(notify.battery(mac(40)))
        item = notify.battery(mac(14))
        self.assertEqual((item["kind"], item["level"]), ("battery", 14))
        self.assertEqual(notify.text(item), ("Battery low · 14%", "time left unknown at this rate — plug in the charger"))
        self.assertEqual(item["head"], "Battery low · 14%")
        self.assertEqual(self.sound.call_args.args, (True,))
        self.assertIsNone(notify.battery(mac(12)))
        self.assertIsNone(notify.battery(mac(13, "charging")))
        self.assertIsNotNone(notify.battery(mac(11)))
        cfg.set("notify.battery_low", 0, "user")
        notify._battery["low"] = False
        self.assertIsNone(notify.battery(mac(5)))
        cfg.set("notify.battery_low", None, "user")

    def test_battery_time_left(self):
        notify._battery.update(low=False, samples=[])
        item = notify.battery({"battery": 14, "battery_state": "discharging", "power": "Battery", "battery_minutes": 95})
        self.assertEqual((item["minutes"], notify.text(item)[1]), (95, "about 1 h 35 min left at this rate — plug in the charger"))
        notify._battery.update(low=False, samples=[(time.time() - 600, 20)])
        item = notify.battery({"battery": 14, "battery_state": "discharging", "power": "Battery"})
        self.assertEqual(item["minutes"], 23)

    def test_mark_read_and_clear(self):
        a = notify.run_finished(run())
        notify.run_finished({**run(), "id": "r2"})
        notify.mark_read({a["id"]})
        self.assertEqual([x["read"] for x in notify.load()], [False, True])
        notify.clear()
        self.assertEqual(notify.load(), [])


if __name__ == "__main__":
    unittest.main()
