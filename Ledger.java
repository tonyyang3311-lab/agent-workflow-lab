import java.util.HashMap;
import java.util.Map;
import java.util.ArrayList;
import java.util.concurrent.*;

// In-memory concurrency exercise. The critical section covers both state changes.
// A production service needs a persistent unique constraint and a database transaction.
public final class Ledger {
    enum Outcome { APPLIED, DUPLICATE, CONFLICT }
    private final Map<String, Long> posted = new HashMap<>();
    private long balance;

    public synchronized Outcome post(String order, long cents) {
        if (order == null || order.isBlank() || cents <= 0)
            throw new IllegalArgumentException("invalid credit");
        Long previous = posted.get(order);
        if (previous != null) return previous == cents ? Outcome.DUPLICATE : Outcome.CONFLICT;
        long next = Math.addExact(balance, cents);
        posted.put(order, cents);
        balance = next;
        return Outcome.APPLIED;
    }

    public static void main(String[] args) throws Exception {
        Ledger ledger = new Ledger();
        ExecutorService pool = Executors.newFixedThreadPool(8);
        try {
            var calls = new ArrayList<Future<Outcome>>();
            for (int i = 0; i < 1000; i++)
                calls.add(pool.submit(() -> ledger.post("example-01", 1250L)));
            int applied = 0, duplicates = 0;
            for (var call : calls) {
                Outcome result = call.get();
                if (result == Outcome.APPLIED) applied++;
                if (result == Outcome.DUPLICATE) duplicates++;
            }
            if (applied != 1 || duplicates != 999 ||
                ledger.post("example-01", 780L) != Outcome.CONFLICT || ledger.balance != 1250L)
                throw new AssertionError("ledger invariant failed");
            System.out.println("applied=1 duplicates=999 conflicts=1 balance_cents=1250");
        } finally {
            pool.shutdownNow();
        }
    }
}
