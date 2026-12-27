// Compute uncovered wall time, not CPU time, inside a parent span.
package main

import (
	"fmt"
	"sort"
)

type span struct{ start, end int }

func exclusive(duration int, children []span) int {
	if duration < 0 {
		panic("negative parent duration")
	}
	parts := append([]span(nil), children...)
	sort.Slice(parts, func(i, j int) bool { return parts[i].start < parts[j].start })
	used, until := 0, 0
	for _, s := range parts {
		if s.start < until {
			s.start = until
		}
		if s.end > duration {
			s.end = duration
		}
		if s.start < s.end {
			used += s.end - s.start
			until = s.end
		}
	}
	return duration - used
}
func main() {
	cases := []struct {
		duration int
		children []span
		want     int
	}{
		{600, []span{{40, 220}, {130, 300}, {355, 555}}, 140},
		{300, []span{{100, 150}, {-30, 80}, {190, 400}}, 60},
		{90, []span{{10, 50}, {20, 35}, {50, 60}}, 40},
		{10, nil, 10},
	}
	for _, c := range cases {
		got := exclusive(c.duration, c.children)
		if got != c.want {
			panic(fmt.Sprintf("got %d, expected %d", got, c.want))
		}
		fmt.Printf("parent=%d ms, uncovered=%d ms\n", c.duration, got)
	}
}
