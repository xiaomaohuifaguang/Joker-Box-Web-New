// 数据展板（/console/displayBoard）统计类型，对应后端 /statisticalCenter/*。

// GET /statisticalCenter/peopleCount：用户统计（PeopleCountVO）。
export interface PeopleCount {
  /** 当前系统用户数 */
  total: number;
  /** 今日注册数 */
  todayRegister: number;
}

// 通用图表数据（GET peopleCreateByDay / apiReqTotal）：x 轴名称集 + y 轴数值集（ChartDataVO）。
export interface ChartData {
  xdata: string[];
  ydata: number[];
}
