#include <stdint.h>
#include <stdio.h>
extern int atto_entry(int64_t *);
int main(void) {
    int64_t value;
    if (atto_entry(&value) != 0) return 1;
    printf("%lld\n", (long long)value);
    return 0;
}
