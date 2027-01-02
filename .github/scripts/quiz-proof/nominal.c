#include <stdint.h>
#include <stdio.h>
#include <string.h>

extern int32_t oreslang_nominal_entry_v1(int64_t *);
int main(int argc, char **argv) {
    int64_t result = 0;
    if (argc != 2 || oreslang_nominal_entry_v1(&result) != 0) return 1;
    if (strcmp(argv[1], "return") == 0) {
        printf("%lld\n", (long long)result);
        return 0;
    }
    return result != 0;
}
