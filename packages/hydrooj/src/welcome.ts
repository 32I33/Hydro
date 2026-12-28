import DomainModel from './model/domain';
import ProblemModel from './model/problem';
import RecordModel from './model/record';

const bulletin = `\
### 欢迎来到 AICOJ

- 使用老师发放的班级账号登录，打开[题库](/p)，从 A+B 开始。
- 用 C++11 编写程序，先自测，再提交。遇到错误时，对照实际输出和预期输出。
- 需要帮助时，查看[做题指南](/wiki/help#first-problem)或联系授课老师。
`;

const defaultProblem = JSON.stringify({
    en: `Read two integers and print their sum.

For example, the input \`1 2\` should produce \`3\`.`,
    zh: `从标准输入读取两个整数，输出它们的和。

例如，输入 \`1 2\` 时，输出 \`3\`。`,
});

const testdatas = {
    'config.yaml': 'time: 1s\nmemory: 64m\n',
    '1.in': '1 2\n',
    '1.out': '3\n',
    '2.in': '1 1\n',
    '2.out': '2\n',
};

const std = `\
// 这是由系统自动提交的测试代码，用于测试系统是否正常运行。
// 如果这个提交返回了 Accepted ，则说明一切正常。
// This is a submission by AICOJ, used to test if judge is working properly.
// If this submission returns 'Accepted', it means everything is fine.

#include<iostream>
using namespace std;
int main() {
  int a, b;
  cin >> a >> b;
  cout << a + b << endl;
  return 0;
}
`;

export default async function apply() {
    if (process.env.CI) return;
    await DomainModel.edit('system', { bulletin });
    const docId = await ProblemModel.add('system', 'P1000', 'A+B Problem', defaultProblem, 1, ['系统测试']);
    // This might fail so we are doing it asynchronously.
    Promise.all(
        Object.keys(testdatas).map(
            (i) => ProblemModel.addTestdata('system', docId, i, Buffer.from(testdatas[i])),
        ),
    ).then(() => RecordModel.add('system', docId, 1, 'cc', std, true));
}
