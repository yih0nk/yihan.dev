Trove is a back office for independent cafes. It keeps inventory current from the cafe's own sales, forecasts the next week of demand, and fills in the vendor order. Four of us built it in the Spring 2026 cohort of LavaLab, USC's startup incubator, working with one cafe from our first pitch in March.

The pitch came from what cafe owners told us. Ordering is done by feel and takes hours every week. Milk and pastries go bad in about two days, so a wrong guess gets thrown away. And the inventory tools that exist are built for restaurants.

I wrote the forecast, the ordering agent, invoice reading and most of the register sync. My teammates built the vendor portal, the recipe tables, the login and the home page.

{fig:shot}

## Inventory | Inventory from sales

The app pulls new paid orders from Clover, the cafe's register, every few minutes while the inventory page is open. Each product has a recipe, so a sale subtracts its ingredients from stock. A latte takes milk and espresso. An oat-milk swap takes oat milk instead, and hot and iced drinks use different amounts.

Stock levels stay current without anyone counting, and anything running low is flagged. Vendor invoices are uploaded as PDFs and read into line items.

## The forecast | The 7-day forecast

An XGBoost model predicts how many of each product will sell on each of the next 7 days, trained on the cafe's own sales. It looks at the day of the week, whether it is a weekend, the month, yesterday's sales, the same day last week, and averages over the last 3, 7 and 14 days. One model covers every product that has a recipe, and recent days count for more than old ones.

The first version trained on a public coffee-shop dataset, and I moved it to the cafe's real orders once we had them. I removed an input that counted days since the data began, because it made the model project the cafe's growth forward into unrealistic numbers. Gift cards and merchandise were dropped from training because they only added noise.

Seven days of predicted drinks, multiplied through the recipes, gives the ingredients needed. Milk is split between whole, oat and almond by what the cafe's customers order. Subtract what is on the shelf, round to whole cartons, and that is the number the order form starts with.

## Ordering | The ordering agent

Vendors take orders through their own websites. The agent opens the vendor's site with Playwright and, at each step, sends a screenshot and the page's form fields to a vision model on Azure OpenAI. The model answers with one action, a click or some text to type, and the agent carries it out. It gets 30 steps.

A person approves the order before the agent starts, and the agent stops at the vendor's review page. I first built it on a browser-agent library and rewrote it on plain Playwright after Demo Day.

## Results | Results

5+ cafes used Trove. Ordering from the forecast, in place of a guess, cut over-ordering by 70%. At LavaLab's Demo Day, Trove won the Best Traction Award ($500).
